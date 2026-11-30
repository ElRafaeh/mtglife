--[[
Pantalla completa para Contador MTG (se ejecuta con el luajit de KOReader).

El gestor de ventanas del Kindle lee unas marcas en el título (WM_NAME) de cada
ventana: "PC:TS" = barra de título + búsqueda, "PC:N" = sin barras.
Este script habla el protocolo X11 directamente por el socket (sin librerías),
busca nuestra ventana (…ID:<app id>), cambia PC:xx por PC:N y lo repite si
mesquite vuelve a poner el título original. Termina al cerrarse la ventana.

Uso: luajit xtitle.lua <app_id> <fichero_log>
]]
local ffi = require("ffi")
local bit = require("bit")
local band, rshift = bit.band, bit.rshift

local APP_ID = arg[1] or "com.local.mtglife"
local LOGF = arg[2]

local function log(msg)
    if not LOGF then return end
    local f = io.open(LOGF, "a")
    if f then f:write(os.date("%H:%M:%S "), msg, "\n"); f:close() end
end

ffi.cdef[[
int socket(int domain, int type, int protocol);
int connect(int fd, const void *addr, unsigned int len);
long read(int fd, void *buf, unsigned long n);
long write(int fd, const void *buf, unsigned long n);
int close(int fd);
int usleep(unsigned int usec);
struct mtg_sockaddr_un { unsigned short sun_family; char sun_path[108]; };
]]
local C = ffi.C

-- ---------------------------------------------------------------- conexión
local fd = C.socket(1, 1, 0)                         -- AF_UNIX, SOCK_STREAM
local sa = ffi.new("struct mtg_sockaddr_un")
sa.sun_family = 1
ffi.copy(sa.sun_path, "/tmp/.X11-unix/X0")
if fd < 0 or C.connect(fd, sa, ffi.sizeof(sa)) ~= 0 then
    log("no se pudo conectar a /tmp/.X11-unix/X0")
    os.exit(1)
end

local function u16(n) return string.char(band(n, 255), band(rshift(n, 8), 255)) end
local function u32(n)
    return string.char(band(n, 255), band(rshift(n, 8), 255),
                       band(rshift(n, 16), 255), band(rshift(n, 24), 255))
end
local function rd16(s, i) return s:byte(i) + s:byte(i + 1) * 256 end
local function rd32(s, i)
    return s:byte(i) + s:byte(i + 1) * 256 + s:byte(i + 2) * 65536 + s:byte(i + 3) * 16777216
end
local function pad(n) return (4 - n % 4) % 4 end

local function send(s)
    local off = 0
    while off < #s do
        local n = C.write(fd, ffi.cast("const char *", s) + off, #s - off)
        if n <= 0 then log("error al escribir en X"); os.exit(1) end
        off = off + n
    end
end

local function recv(n)
    if n == 0 then return "" end
    local buf = ffi.new("uint8_t[?]", n)
    local got = 0
    while got < n do
        local r = C.read(fd, buf + got, n - got)
        if r <= 0 then log("conexión X cerrada"); os.exit(1) end
        got = got + r
    end
    return ffi.string(buf, n)
end

-- Saludo inicial (orden de bytes little-endian, protocolo 11.0, sin autenticación)
send("l\0" .. u16(11) .. u16(0) .. u16(0) .. u16(0) .. "\0\0")
local hdr = recv(8)
local body = recv(rd16(hdr, 7) * 4)
if hdr:byte(1) ~= 1 then
    log("X rechazó la conexión: " .. body:sub(1, hdr:byte(2)))
    os.exit(1)
end
local vendorLen = rd16(body, 17)
local numFormats = body:byte(22)
local screenOff = 32 + vendorLen + pad(vendorLen) + 8 * numFormats
local ROOT = rd32(body, screenOff + 1)

-- Lee la siguiente respuesta (salta eventos). Devuelve nil si es un error.
local function reply()
    while true do
        local h = recv(32)
        local t = h:byte(1)
        if t == 0 then return nil end
        if t == 1 then return h .. recv(rd32(h, 5) * 4) end
    end
end

-- ------------------------------------------------------------- peticiones
local function internAtom(name)
    local n = #name
    send(string.char(16, 0) .. u16(2 + (n + pad(n)) / 4) .. u16(n) .. "\0\0" ..
         name .. string.rep("\0", pad(n)))
    local r = reply()
    return r and rd32(r, 9) or 0
end

local function queryTree(w)
    send(string.char(15, 0) .. u16(2) .. u32(w))
    local r = reply()
    local kids = {}
    if not r then return kids end
    for i = 0, rd16(r, 17) - 1 do kids[#kids + 1] = rd32(r, 33 + 4 * i) end
    return kids
end

local function getProperty(w, prop)
    send(string.char(20, 0) .. u16(6) .. u32(w) .. u32(prop) .. u32(0) .. u32(0) .. u32(1024))
    local r = reply()
    if not r then return nil end
    local fmt = r:byte(2)
    if fmt == 0 then return nil end
    return r:sub(33, 32 + rd32(r, 17) * fmt / 8)
end

local function changeProperty(w, prop, ptype, data)
    local n = #data
    send(string.char(18, 0) .. u16(6 + (n + pad(n)) / 4) .. u32(w) .. u32(prop) .. u32(ptype) ..
         string.char(8, 0, 0, 0) .. u32(n) .. data .. string.rep("\0", pad(n)))
end

local WM_NAME, STRING = 39, 31
local NET_WM_NAME = internAtom("_NET_WM_NAME")
local UTF8_STRING = internAtom("UTF8_STRING")
local NEEDLE = "ID:" .. APP_ID

-- Busca nuestra ventana recorriendo el árbol de ventanas
local function find(w, depth)
    local name = getProperty(w, WM_NAME)
    if name and name:find(NEEDLE, 1, true) then return w, name end
    if depth >= 6 then return nil end
    for _, k in ipairs(queryTree(w)) do
        local fw, fname = find(k, depth + 1)
        if fw then return fw, fname end
    end
    return nil
end

-- ----------------------------------------------------------------- bucle
log("conectado a X, raíz 0x" .. string.format("%x", ROOT))
local found, waited = false, 0
while true do
    local w, name = find(ROOT, 0)
    if w then
        if not found then log("ventana: " .. name); found = true end
        local newname = name:gsub("PC:%u+", "PC:N", 1)
        if newname ~= name then
            changeProperty(w, WM_NAME, STRING, newname)
            changeProperty(w, NET_WM_NAME, UTF8_STRING, newname)
            log("renombrada -> " .. newname)
        end
        C.usleep(1500000)
    else
        if found then log("ventana cerrada, fin"); break end
        waited = waited + 1
        if waited > 60 then log("no apareció la ventana"); break end
        C.usleep(500000)
    end
end
C.close(fd)
