/*
 * Contador de vidas MTG (Commander) para Kindle (mesquite / WebKit 533).
 * ES5 puro: sin flexbox, sin let/const, sin arrow functions.
 *
 * Funciona igual en el Kindle y en la vista previa del navegador:
 * si existe window.MTG_PREVIEW, se usa en lugar de las APIs del Kindle.
 */
(function () {
    "use strict";

    var APP_ID = "com.local.mtglife";
    var STORE_KEY = "mtglife_state_v3";
    var LIFE_OPTIONS = [40, 30, 20];
    var MAX_PLAYERS = 6;
    // Mesas posibles: [arriba, abajo, lateral izquierdo, lateral derecho].
    // Tiene que estar aquí arriba: newState() la usa al crear la primera partida.
    var LAYOUTS = {
        2: [[1, 1, 0, 0]],
        3: [[1, 2, 0, 0], [2, 1, 0, 0], [1, 1, 0, 1], [1, 1, 1, 0]],
        4: [[2, 2, 0, 0], [1, 1, 1, 1], [1, 2, 0, 1], [1, 3, 0, 0], [3, 1, 0, 0]],
        5: [[2, 2, 0, 1], [2, 2, 1, 0], [2, 3, 0, 0], [3, 2, 0, 0], [1, 2, 1, 1]],
        6: [[3, 3, 0, 0], [2, 2, 1, 1], [2, 3, 0, 1]]
    };
    var DELTA_MS = 3000;
    var CMD_LETHAL = 21;
    var POISON_LETHAL = 10;

    // Textos de la interfaz. El idioma se cambia en Ajustes y se guarda con la partida.
    var T = {
        en: {
            dead: "DEAD", deadPoison: "DEAD BY POISON", deadCmd: "DEAD BY COMMANDER",
            starts: "GOES FIRST", commander: "Commander", more: "More",
            sure: "Sure?", restart: "Restart", random: "Random", settings: "Settings",
            exit: "Exit", close: "Close",
            yourLife: "Your life", tapPanel: "Tap the panel of whoever dealt you damage",
            done: "Done", removePartner: "Remove partner", addPartner: "+ Partner",
            cmdA: "Commander A", cmdB: "Commander B", theirCmd: "Their commander",
            lethal: "LETHAL", dealtYou: "has dealt you",
            yes: "Yes", no: "No", life: "Life", poison: "Poison", tax: "Commander tax",
            monarch: "Monarch", initiative: "Initiative",
            hasPartner: "My commander has a partner", eliminated: "Eliminated", back: "Back",
            randomTitle: "Random: dice, coin and who goes first", whoStarts: "Who goes first?",
            coin: "Coin", heads: "Heads", tails: "Tails",
            playersLayout: "Players and table layout", players: "players",
            startLife: "Starting life (restarts the game)", screen: "Screen",
            landscape: "Landscape", portrait: "Portrait",
            flipTop: "Rotate the top row (players sitting opposite)",
            layoutNote: "Picking a table restarts the game. Dark grey: opposite (rotated). Light grey: side."
        },
        es: {
            dead: "MUERTO", deadPoison: "MUERTO POR VENENO", deadCmd: "MUERTO POR COMANDANTE",
            starts: "EMPIEZA", commander: "Comandante", more: "Más",
            sure: "¿Seguro?", restart: "Reiniciar", random: "Azar", settings: "Ajustes",
            exit: "Salir", close: "Cerrar",
            yourLife: "Tu vida", tapPanel: "Toca el panel de quien te ha hecho daño",
            done: "Hecho", removePartner: "Quitar compañero", addPartner: "+ Compañero",
            cmdA: "Comandante A", cmdB: "Comandante B", theirCmd: "Su comandante",
            lethal: "LETAL", dealtYou: "te ha hecho",
            yes: "Sí", no: "No", life: "Vida", poison: "Veneno", tax: "Impuesto de comandante",
            monarch: "Monarca", initiative: "Iniciativa",
            hasPartner: "Mi comandante tiene compañero", eliminated: "Eliminado", back: "Volver",
            randomTitle: "Azar: dados, moneda y quién empieza", whoStarts: "¿Quién empieza?",
            coin: "Moneda", heads: "Cara", tails: "Cruz",
            playersLayout: "Jugadores y disposición", players: "jugadores",
            startLife: "Vida inicial (reinicia la partida)", screen: "Pantalla",
            landscape: "Horizontal", portrait: "Vertical",
            flipTop: "Girar la fila de arriba (jugadores de enfrente)",
            layoutNote: "Elegir una mesa reinicia la partida. Gris oscuro: enfrente (girado). Gris claro: lateral."
        }
    };
    function L(key) { return (T[state.lang] || T.en)[key]; }
    // Idioma de una instalación nueva: español si el dispositivo está en español; si no, inglés
    function defaultLang() {
        var n = "";
        try { n = String(window.navigator.language || window.navigator.userLanguage || ""); } catch (e) {}
        return n.toLowerCase().indexOf("es") === 0 ? "es" : "en";
    }
    var MINUS = "−";
    var PREVIEW = window.MTG_PREVIEW || null;
    var SKULL = "data:image/png;base64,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";
    var ICONS = { "crown": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAANMSURBVHhe7ZshkxQxEIVbIpFIJBJ5EolEIpFIJOdw4HDwExAIDFXgkMiTSCQSiYR6VaRqq7dnJkl30ll4r+ozdzvJzHud2UzvrghFURRFXabuicgDEbmv/0GN0y0ReSkiv0Tkt+KdiNzRB1BxQqV/M4w/5cffVUEFC5X/3TDc4idXQrzeGkbv8UkPQPUL1W/d84+4qwei+oR7vza3hkd6IKpPTw1za3ihB6L6hF2NNreGJ3ogqk+3DXNr4ANaoL4YBu+BLSsVKLQdWnZCfBgboMeVITzTB1Jxwkr4apgO/sk2xKodxzfK/Pf6Bcly+bZ6xxHzW+fWdbGBCvHtEjqOr41zAh/0CycqxLdL6DhuVX8hYxWE+XYJHcet6i9krIIQ3y6h41jblHuoDxyoMN9qL04zs+OI6tbzW9zoAwcqzLfVO46tF3p2gYMU5tvqHcfa6i/MWgVhvq3cccQ9Xc9bw9lFDlCob6t2HFHNeu4asO/Gm+Rohfm2YscR93I9bwszGnOhvq3Wceyt/sKsVRDq217HEbzSBwwS7uF67h6e64EH6dqYu3DYhrB0JSIfjcHA6Dc4VC1OWs/bAypz8/E/SFvF8rnH+FNhv6oHLYwMAUtVz+cBLYxR2jIfnO33W7UXABgRQmT1F0atgj3zwfAAQHQIuGfrOSKIXgVH5oMpAYCoEI7azV7MB6AO1ZgPpgUAIkI4ajd7iWhX15oPpgYAPCGMrv6CZxW0mA+mBwB6Qxhd/YXeVdBqPkgJALSG0Npu9tL6oU2P+SAtANASQmu72UtLu7rXfJAaAKgJYXb1F2o+tPGYD9IDAEchzK7+wtEq8JoPlggAbIXQ+2FLFFvnFWE+WCYAYF2st93sxWpXR5kPlgoAnIbg/bAlitMefaT5YLkAQAkhu/oLZRVEmw+WDADgy6r6b5ng22r6bxEsG8D/AgNIhgEkwwCSYQDJMIBkGEAyDCAZBpAMA0iGASTDAJJhAMkwgGQYQDIMIBkGkAwDSIYBJMMAkmEAybgDwC/8MAjpw/ULSYqiKIqiEsVdkA/3LgiD6L0tqQf+ucQAfDCAZBhAMgwgGQaQDANIhgEkwwCSYQDJMIBk3AGwF+TD3QuiKIqiKIqiqGD9AULlaPeUye6gAAAAAElFTkSuQmCC", "initiative": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAS4SURBVHhe7ZyhsttWFEUPDCwMDCwsDMwnFBYWBgYWlgXmEwILCwsLAwMLAwsDC5s506eZPWv89pXsa1l295rZ5GXtK9nHT5aeFVeFEEIIIYT74s2JhMm8qKofq+pjVf1ZVV+q6t8Vaa/936rqp6r6jguH5+kn6+eq+r2q/jnx5J6bP6rqbVW95AbDf/QhpJ8kPnHXyKen36xQVT88vdr5JO2RPky95g79X+hDQR/b+aTcIv0C+J47+Mj8Ovn4Pisfnt74H5Z+cH1mwgd+pPT7w0OeNfUh5/OJB3zE9Glsvzc9DP1g/j7xQI+cr49yptQP4ojH+7X5hQ/onuhTvHt+8pf01fTd8erKh53noDcj/SK6q+uFPtuZ+YZ7CVzr3PQb8938GWPWle1MuPY56VPUw18n9EUWd3xrrgm3tTV99X5Y+lf0kjfdLfSgmS1w21ty2GuESw49W2F/1hpr0u9vh6NfFdzRtTkHrjFznTU53EXaua/+c+E6s9ca5VC/Bf1q4A6uySVwrWusN8o7LnIr+vSMOzfKpXC9a63p0heaN6eveLlja3IpXG/Gmg3XHOXmd2P0B93cqVFmwDWvua7Ley6wN/25KndqlOfgeb07t+eas9ZtuK5L/4niZvQnR1svvBx0nU9vltvQHeVmnyf3/TvcmVEcdJ1Pb5a7QN9l9Bt1NbZ+vjuCvuvQm+Uu0Hfps8Cb8NeJnXEZQd916M1yF+i79MeXN6E3zJ1xGUHfdejNchfoj7L7n6l7g9wJlzWw43r0ZrkKOy59PbQrWy/A1sCO69Gb5SrsuOx+QdYb5E64rIEd16M3y1XYcdn9g/veIHfCZQ3suB69Wa7Cjsvuf5jrDXInXNbAjuvRm+Uq7Ljsfi3QG+ROuKyBHdejN8tV2HHJACgI9JyrsOOSAVAQ6DlXYcclA6Ag0HOuwo5LBkBBoOdchR2XDICCQM+5CjsuGQAFgZ5zFXZcMgAKAj3nKuy4ZAAUBHrOVdhxyQAoCPScq7DjkgFQEOg5V2HHJQOgINBzrsKOSwZAQaDnXIUdlwyAgkDPuQo7LhkABYGecxV2XDIACgI95yrsuGQAFAR6zlXYcckAKAj0Frfv7Fi+b+7UF3Sw45IBUBDodforCHhfa9/prPf3sOOSAVAQ6Lnof0Plv7lkABQEeqMsdzvz5y4ZAAWB3ijLLSb8uUsGQEGgN8ryFTX8uUsGQEGgN8pymyF/7pIBUBDouei9/vw3lwyAgkCvc+pLYvvJ17uc+e8uGQAFgd7i9qGmH0fn1FcPsOOSAVAQ6DlXYcclA6Ag0HOuwo5LBkBBoOdchR2XDICCQM+5CjsuGQAFgZ5zFXZcMgAKAj3nKuy4ZAAUBHrOVdhxyQAoCPScq7DjkgFQEOg5V2HHJQOgINBzrsKOSwZAQaDnXIUdlwyAgkDPuQo7LhkABYGecxV2XDIACgI95yrsuGQAFAR6zlXYcckAKAj0nKuw45IBUBDoOVdhxyUDoCDQc67CjksGQEGg51yFHZcMgIJAz7kKOy4ZAAWBnnMVdlwyAAoCPecq7LhkABQEes5V2HHJACgI9JyrsOOy+wD0pqY1WQM7rkdvlquw47L711aGEMKFfANGYZLLUnSjiQAAAABJRU5ErkJggg==", "poison": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAO7SURBVHhe7Z0r0BQxEIRXIpFIJBKJRCKRSCQSicQhkUgkEolEIpFIJBL5S6iuYquOruwjs3n0JPNVteEu++eyyew8kmVZgiAIgsAvD/gfgnbcW5blZ9yEfrxeluXPsizv+YOgPpj9v/7dgLtYBe1ZZ/+qWAUNuZ39q2IVNOQNDX6sgoZglmO28+CveswNgrJglvOg3+ozNwjKcTT7YxVU5mNisFP6yg2D6zxNDPSeXvIFAjtwO38kBnlPcFPDLS3E28QAnxFMVnCRhycfvFuC6Qou8CUxqDlCthQmLDDwIjGgFr3jCwfH3E/ke6yCCYvYIJMPiYG8om/8B4Jtcn3+s0ISLzigpOlhwRQ94j8Y/M+nxMCV1PfwirZB+oAHrIbCK0qAgOt3YrBq6Ql3YHaQweRBqqkI0G7YKjHWFlzd6UGAdCXXc1XPuEMzYUkzl9bUaeuj+m4rTVlHrhXtWjVVBa1mtGsVnkNwhaegdrRr1RQJu1bRrlUofw5L62jXIpiiYaNkLHH+wYqCazxclPwq8UOVNVTC7urOhl4axhS1TrSV0hCmyJvpYbk2RV5ND8utKfJqelguTZF308NyZYpSh+i8y9UhQD5COopcHAJUzHSWlPwWR5UiSy1JF2/OHqLzLtlVMPrsXyVZN5hl9q+SO3nTa29PL6GqJ8XInk9KWO3w+CTA5ibu4AxCtC/B1YfvLfyZsmRcUuvutj34u4pCfbt7kg7eD3fsjM7AbRTVPVVttf9n4XZq6v4csKSdc+C2auqepkYHuFNHyoHbqqn7+ygsAVgu3F5J3W9A7usELPA1lNT9lE3uNnMLfA0lofjUFex84E7tyQJfQ0ndk3IIRLhTe7LA11CSxMn7nB3PFvgaSpJIyOWkIizwNVSEjKgEubFADtxWSTI1AeRDuHN7yoHbKgkuuAw4+s8d3FIO3FZFMD/dM6G31DBD3EZJMuZnJdcMQXvwd9UkZX5W8DIk7uiRUvB31IT6t5T5WclNS3iV9Kl61Em5wyMJq1ya0TdodS9BnsFSI/AgmV0QR+ABZXkgKwv5LjcHNADS1DnBmbLcvr4A27hzMqWqcv1aM3Te80O5+7aTEli2rihoqFfXPHdkjrBih5j5DB7M6t4RHAfZI0glgIta+v8GKCX4+RIlxhYgm6hyqAOmsfv2kh5gNeCH97oRGHg8aKeZ9Vu0vhEx8BvgRiDVi2pTaY8Jng1sPLybGPiTIPxHqdPqOWG7DI5PuY5klcAuNBR9IJgQFgYanw3tRgZBEBTiLw30+vV4vk0KAAAAAElFTkSuQmCC", "sword": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAJpSURBVHhe7dohbxVBEMDxkUgkspKPgUQikf0ICAQSUc9HQKIwGAwJeAQShUaCQ5ZMcpNsNnN3uzuzbOn7/5JJyHv0kvtPu+m7VAQAAAAAAAAAAAB7HojIcxF5W7+BeSz6OxH5IyK3278xkRe9HH0Pyc6i2+h7+n+RRGPqmX4UvRyOn0Qa/6MT+Wg4fpKMxOf4STISX4fjJ8FofB2On6BIfI6foEh8HY6fgGh8HY6fQRnxOX4GZcV/Wl8Y54i/EPEXIv5CxF+I+AsRfyHiL0T8hYi/EPEXIv5CxF+I+AsRv4He3Ixn5sRvcL3dqIbKXALxG1h8m6wlEL9BHd8mugTiN9iLbzO6BOI3OItv07sE4jd67dz43rQugfidMpdA/EEZSyB+UGQJxE8ysgTiJ+tdwgfn9Z4hvqNnCV+3iPXrLUP8A7OXQPwGs5ZA/A7ZSyD+gKwlED8gugTiB+mDuy9O7L0pl0D8oPKpae8SfhM/xntk3bOETzvPjtDAiz+yhPrZERocxbdhCZO0xLdhCcl64tuwhCQj8XW+iciN8/resARHJP7D7Ro9H9ZYQiEjvmEJJ662SDqvROSlE6ZlvPiGJezQ4HWAkTmKb1hC5ZHzgGxkWuIbllAYPefL6Ylvepbwpv7i+yS6gJH4pmUJkev/F545N906GXGOlpBx/TtPz9efzs2fTWYcbwmZ17/z9IytAxzNjwlxyiVcVHylnwF6fgre1xdIoku4uPjmiRN6bz7XX5zoXv/KeeaFE9ubmQu4ePpb0S8nejm6KEz0+OAvm79f+jHxL+ljCv1ut4d0+qENAAAAAACg8Bfc+gOzARai9wAAAABJRU5ErkJggg==", "tax": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAVlSURBVHhe7Z0t8BxFEEdbIiORkchIJBIZiURGRkbikMhIZGQkEolERkZGRiJJ/Yr/VR0vPbvTM727s3vzqp677p25/ZjPvTObTCaTyWQymYzPN2b2Q4XPGDiJ862Z/WRmv5rZn2b2ycz+Dfj5Ke43M/vZzJ7zAJOveWlmb83sg/OFZvjRzH5/OrG6myZm9t3TVRq9wnvVHaKT/T0L9Cjoi3/vfDFHqEfVw5wIPdt15fFLGEFdEJdtK9Qz+cXM/nEqPpp6JOpCuQyvD3jG96o2QhfMqRtrXfV/OJU7k3+f9W7Qs3Sr7uTe6u49VSOt0ahuYVYk0xL8XJZquzR+GJ5XyQ1tBszZoxroYcnoXu4BjxlV7dpw8029X/4RsAwRNXgbpoekbiYLGPFoWJ5addEdjhrc1mf+SLBstarNOwx1NVt6OyPDsq6pi08X4e6oEWrp558BlnlNXYS7zyG1jHDPBMu+pkbMuzXKLY3uGWEd1txljKB5kejE2plhXZZUe6B1jk3RWeaBl7wCrNOSWlPYDF39kS7nlWDdlnzB4Cy0oM2DlbwirGNJjZLT0VnlgZa8KqxnSe3wSCWygH5lWNeS6pamEbn6HwHWuWTaXRCZ6RwNls8zCuNLarDajUZ3tfM9I8Gy1RiBsSW715O1DMekJUeAZYpaC+NKvmFglHdOUs9RYLlarIVxnt1dUm1oZVLPEWCZWq2FcZ4auDZP0mmKlQlLjgDLRGs/d//ZJRhTsnm9QPvqmcwzA+aM5mcM9eBn1j7vwThP7bBrorb7mQFzRvMzpiaen6uJIYzzbO6O/uUk88yAOaP5GVMTz8/VxBDGeWr6vok9+//MmZ3fg8dpOSbjSob3EWkAwSQlM2DO7PwePE7rMRnrGd5bqpabSTyzYN4tjnEPj9FzPMZ7qkMT4kcniWcWzLvFMe7hMXqOx3jP8P6hLbqgjM2wBebYMt/NcFf0qieA8bQF5vAMnwDdMkziGYGxGUZgLG2FeTzDJ+BqdwDjaA/M5fnQJ4Ax0fg1mNMzfAK0nMYknlkwb8YxmIdmwbye2k0Y4uzjAOagmTC3Z3gcoC12TFIyA+bszc8cvfmWYH5PjavC1O6Cy4A5e/IzvifXGsxfsmltWHtbmMgzA+Zszc/Y1jy18BiemtRsYs/1YOZsyc+4HmthnKem9ZtQ14nJPDNgzpb8jOuxFsZ5Nr83UNsTkkfD8vRaA2NKNu+Q02r+ng1xDyxPrzUwpmR4MeYe7WthQs+jYXl6rYExnt2bdCPvgx0Fy5HhGvx8Sf3qYxeRt2IeCda9ZMrbMvPdgP/DOpfsfvzcqJ2Yk48A61wyPAG3RO2oWF4Z1rWk9gI17wn1mHfBf7CuJVOv/hu1O+XkFWEdS2pHeerVfyPyrpi8Eqzbks0j3xoiPSJ5BVinJdN6PiV0F9SOC26eHdZnyaaFlyiP9HsRrMuSm/5OxD2aXKp9denes8HyL7n7jzZpzTj6KJJngGWucZdHD4mMDe4dGZa1xk36/LXoPVgWqMYRYRlr1LLt4dSuHXuOAMtUqwammwy4oqgQkbkizyNgGSJqrmfXRneNrJ+r3wMeM6p6PCnz/NmoexodKS+ZCXO3qjt9qCvfQ8twLHiGERibodq6IZ75NehXVlrGCaN6aFezFT0nW0bMI6nn/SGDrCy0qJ/ZLuyptuRs/kOse6EXlWv3GB2tGtpTX/VLaPoio7u6herbh1+kOCt6CzP6G9Rbqee8plRO08PJQhXWiegdRbeqO1FffNfezatw+1vbrR9P6pU99N/Y1nD7N219UZGdGJ66u/Sb1/NftTvRHaKeiV4aWVMN/ZBzNZPJZDKZTAbhC+YOzdU51WsFAAAAAElFTkSuQmCC" };

    var state = load() || newState(4, 40);
    var view = { mode: "board", cmdTarget: -1, menu: false };   // board | cmd | more | dice | settings
    var deltas = {}, deltaTimers = {};
    var resetArmed = false, resetTimer = null;
    var counters = {};   // key -> objeto contador (para actualizar sin redibujar todo)
    var angles = [];   // giro (grados) del panel de cada jugador
    var W = 0, H = 0;
    var diceResult = "", diceDetail = "";
    var starter = -1;   // jugador elegido para empezar (se marca en su panel)
    var picking = -1;   // panel iluminado durante el sorteo
    var spinTimer = null;

    // ================================================================ estado
    function newPlayer(life, n) {
        var cmd = [], j;
        for (j = 0; j < n; j++) cmd.push([0, 0]);
        return { life: life, poison: 0, tax: 0, partner: false, dead: false, cmd: cmd };
    }

    function newState(players, start, prev) {
        var s = {
            v: 3, players: players, start: start,
            flip: prev ? prev.flip : true,
            orient: prev ? prev.orient : "landscape",
            lang: prev && prev.lang ? prev.lang : defaultLang(),
            layout: prev && prev.layout && layoutSum(prev.layout) === players ? prev.layout : LAYOUTS[players][0],
            monarch: -1, initiative: -1, p: []
        };
        var i;
        for (i = 0; i < players; i++) {
            s.p.push(newPlayer(start, players));
            if (prev && prev.p[i]) s.p[i].partner = prev.p[i].partner;
        }
        return s;
    }

    function load() {
        try {
            var s = JSON.parse(window.localStorage.getItem(STORE_KEY));
            if (!s || s.v !== 3 || !s.p || s.p.length !== s.players) return null;
            // Las partidas guardadas antes de haber idiomas estaban en español
            if (s.lang !== "en" && s.lang !== "es") s.lang = "es";
            return s;
        } catch (e) { return null; }
    }
    function save() {
        try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
    }
    function resetGame() {
        state = newState(state.players, state.start, state);
        clearDeltas();
        save();
    }
    function clearDeltas() {
        var k;
        for (k in deltaTimers) if (deltaTimers.hasOwnProperty(k) && deltaTimers[k]) clearTimeout(deltaTimers[k]);
        deltas = {}; deltaTimers = {};
    }

    function maxCmd(i) {
        var m = 0, j, c = state.p[i].cmd;
        for (j = 0; j < c.length; j++) m = Math.max(m, c[j][0], c[j][1]);
        return m;
    }
    function lethalReason(i) {
        var p = state.p[i];
        if (p.dead || p.life <= 0) return L("dead");
        if (p.poison >= POISON_LETHAL) return L("deadPoison");
        if (maxCmd(i) >= CMD_LETHAL) return L("deadCmd");
        return "";
    }

    // ============================================================== helpers
    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined && text !== null) e.appendChild(document.createTextNode(String(text)));
        return e;
    }
    function px(n) { return Math.round(n) + "px"; }
    function place(e, x, y, w, h) {
        e.style.left = px(x); e.style.top = px(y);
        e.style.width = px(w); e.style.height = px(h);
    }
    function setText(node, text) {
        while (node.firstChild) node.removeChild(node.firstChild);
        node.appendChild(document.createTextNode(String(text)));
    }
    function num(n) { return (n < 0 ? MINUS : "") + Math.abs(n); }
    function deltaText(d) { return d ? ((d > 0 ? "+" : MINUS) + Math.abs(d)) : ""; }
    function root() { return document.getElementById("app"); }
    function clearApp() {
        var app = root();
        while (app.firstChild) app.removeChild(app.firstChild);
        counters = {};
        return app;
    }
    function measure() {
        var host = root().parentNode;
        W = PREVIEW ? host.clientWidth : (window.innerWidth || document.documentElement.clientWidth || screen.width);
        H = PREVIEW ? host.clientHeight : (window.innerHeight || document.documentElement.clientHeight || screen.height);
        // Si el Kindle aún no ha dado un tamaño válido, usar el de la pantalla
        if (!(W > 200)) W = (state.orient === "landscape") ? 1648 : 1236;
        if (!(H > 200)) H = (state.orient === "landscape") ? 1236 : 1648;
        var app = root();
        app.style.width = px(W);
        app.style.height = px(H);
        document.documentElement.style.fontSize = px(Math.min(W, H) / 28);
    }


    // Línea de estado: texto, o lista de textos y fichas {icon, n}
    function setStatus(node, items, size) {
        while (node.firstChild) node.removeChild(node.firstChild);
        if (typeof items === "string") items = items ? [items] : [];
        var k;
        for (k = 0; k < items.length; k++) {
            var it = items[k];
            if (typeof it === "string") {
                node.appendChild(el("span", "stext", it));
                continue;
            }
            var chip = el("span", "chip");
            var img = el("img", "chipicon");
            img.src = ICONS[it.icon];
            img.style.height = img.style.width = px(size * 1.1);
            chip.appendChild(img);
            if (it.n !== undefined) chip.appendChild(el("span", "chipnum", it.n));
            node.appendChild(chip);
        }
    }

    // Etiqueta con icono: "@crown Monarca"
    function labelTd(label) {
        var td = el("td", "olabel");
        if (label.charAt(0) === "@") {
            var sp = label.indexOf(" ");
            var img = el("img", "licon");
            img.src = ICONS[label.substring(1, sp)];
            td.appendChild(img);
            label = label.substring(sp + 1);
        }
        td.appendChild(document.createTextNode(label));
        return td;
    }

    function bumpDelta(key, amount) {
        deltas[key] = (deltas[key] || 0) + amount;
        if (deltaTimers[key]) clearTimeout(deltaTimers[key]);
        deltaTimers[key] = setTimeout(function () {
            deltaTimers[key] = null;
            deltas[key] = 0;
            if (counters[key]) counters[key].update();
        }, DELTA_MS);
    }

    // ===================================================== contador genérico
    // Un recuadro con título, número grande, zonas −/+ y botones abajo.
    // o: { key, title, value(), change(n), status(), lethal(), buttons:[{text,fn}], big }
    function makeCounter(parent, x, y, w, h, o) {
        var box = el("div", "cell");
        place(box, x, y, w, h);

        var unit = Math.min(w, h);
        var hasBtns = o.buttons && o.buttons.length;
        var bh = hasBtns ? unit * 0.13 : 0, m = unit * 0.035;
        // Zona útil = todo el panel menos la fila de botones. El número va centrado ahí.
        // insetTop / insetBottom: hueco que se deja libre para el botón del menú
        var it = o.insetTop || 0, ib = o.insetBottom || 0;
        var area = h - bh - m - it - ib;
        var lifeSize = Math.min(area * 0.55, w * 0.28);
        var nameSize = Math.max(unit * 0.06, 14);
        var lifeTop = it + (area - lifeSize) / 2 + (o.title ? nameSize * 0.5 : 0);

        var name = el("div", "name", "");
        name.style.top = px(it + h * 0.035);
        name.style.fontSize = px(nameSize);
        var status = el("div", "status", "");
        status.style.top = px(it + h * 0.035 + nameSize * 1.35);
        status.style.fontSize = px(nameSize * 0.8);
        var life = el("div", "life", "");
        life.style.fontSize = px(lifeSize);
        life.style.top = px(lifeTop);
        var delta = el("div", "delta", "");
        delta.style.fontSize = px(nameSize * 1.3);
        delta.style.top = px(lifeTop + lifeSize);

        var skull = el("img", "skull");
        skull.src = SKULL;
        var skH = lifeSize * 1.05;
        place(skull, (w - skH * 200 / 220) / 2, lifeTop - lifeSize * 0.05, skH * 200 / 220, skH);
        skull.style.display = "none";

        box.appendChild(name); box.appendChild(status);
        box.appendChild(life); box.appendChild(delta); box.appendChild(skull);

        if (o.change) {
            var minus = el("div", "zone minus", MINUS);
            var plus = el("div", "zone plus", "+");
            // − y + a la altura del centro del número
            var signSize = unit * 0.16;
            minus.style.fontSize = plus.style.fontSize = px(signSize);
            minus.style.height = plus.style.height = px(it + area);
            minus.style.lineHeight = plus.style.lineHeight = px(signSize);
            minus.style.paddingTop = plus.style.paddingTop = px(lifeTop + lifeSize / 2 - signSize / 2);
            // Separados del número: cada símbolo a ~13% del borde exterior del panel
            minus.style.textAlign = "left"; plus.style.textAlign = "right";
            minus.style.paddingLeft = plus.style.paddingRight = px(Math.max(8, w * 0.13 - signSize * 0.3));
            // Cada mitad del panel es una zona: izquierda −1, derecha +1 (símbolo centrado)
            minus.style.width = plus.style.width = px(w / 2);
            minus.onclick = function () { tap(-1); };
            plus.onclick = function () { tap(1); };
            box.appendChild(minus); box.appendChild(plus);
        }

        if (hasBtns) {
            // El ancho depende del texto: cortos (−5, +5, Más), medios (More) y largos
            var n = o.buttons.length, k, totalW = 0, weights = [];
            for (k = 0; k < n; k++) {
                var tl = o.buttons[k].text.length;
                weights.push(tl <= 3 ? 1 : tl <= 5 ? 1.5 : 2.5);
                totalW += weights[k];
            }
            var free = w - m * (n + 1), bx = m;
            for (k = 0; k < n; k++) {
                var bt = o.buttons[k];
                var bw = free * weights[k] / totalW;
                var iconW = bt.icon ? bh * 0.6 + 8 : 0;
                var fs = Math.min(bh * 0.42, (bw - iconW - 12) / (bt.text.length * 0.6));
                var iconOnly = bt.icon && fs < bh * 0.3;
                var b = el("div", "small", iconOnly ? "" : bt.text);
                if (bt.icon) {
                    var bi = el("img", "btnicon");
                    bi.src = ICONS[bt.icon];
                    bi.style.height = bi.style.width = px(bh * 0.6);
                    if (iconOnly) bi.style.marginRight = "0";
                    b.insertBefore(bi, b.firstChild);
                }
                place(b, bx, h - bh - m - ib, bw, bh);
                bx += bw + m;
                b.style.lineHeight = px(bh - 4);
                b.style.fontSize = px(Math.max(fs, 10));
                b.onclick = (function (node, fn) {
                    return function () { fn(); };
                })(b, bt.fn);
                box.appendChild(b);
            }
        }

        var c = {
            update: function () {
                var lethal = o.lethal ? o.lethal() : "";
                var dead = !!(lethal && o.skull);
                setText(name, o.title ? o.title() : "");
                setStatus(status, o.status ? o.status() : "", nameSize);
                setText(life, dead ? "" : num(o.value()));
                setText(delta, dead ? "" : deltaText(deltas[o.key]));
                skull.style.display = dead ? "block" : "none";
                var picked = o.player !== undefined && (picking === o.player || starter === o.player);
                box.className = "cell" + (lethal ? " " + (o.lethalClass || "dead") : "") + (picked ? " pick" : "");
            }
        };
        function tap(amount) {
            var applied = o.change(amount);
            if (applied === undefined) applied = amount;
            if (starter >= 0) { var s = starter; starter = -1; if (counters["life" + s]) counters["life" + s].update(); }
            if (applied === 0) return;
            save();
            bumpDelta(o.key, applied);
            c.update();
            if (o.after) o.after();
        }
        c.tap = tap;
        parent.appendChild(box);
        counters[o.key] = c;
        c.update();
        return c;
    }

    // ============================================================ tablero
    // Disposición = [arriba, abajo, izquierda, derecha]: cuántos jugadores se
    // sientan en cada lado de la mesa. Los laterales ocupan todo el alto.
    function layoutSum(l) { return l[0] + l[1] + (l[2] || 0) + (l[3] || 0); }
    function currentLayout() {
        var l = state.layout;
        if (!l || layoutSum(l) !== state.players) l = LAYOUTS[state.players][0];
        return [l[0], l[1], l[2] || 0, l[3] || 0];
    }

    // Lado de la mesa de cada jugador: primero arriba, luego abajo, izq., der.
    function sideOf(i) {
        var l = currentLayout();
        if (i < l[0]) return "top";
        if (i < l[0] + l[1]) return "bottom";
        if (l[2] && i === l[0] + l[1]) return "left";
        return "right";
    }
    // Giro del panel para que lo lea quien se sienta en ese lado
    function angleForSide(side) {
        if (side === "top") return state.flip ? 180 : 0;
        if (side === "left") return 90;
        if (side === "right") return 270;
        return 0;
    }
    function seatAngle(i) { return angleForSide(sideOf(i)); }

    // Geometría de la mesa en un rectángulo Wd × Hd (también para los dibujos)
    function seatGeometry(l, Wd, Hd, stripH) {
        var top = l[0], bot = l[1], left = l[2] || 0, right = l[3] || 0;
        var sideW = (left || right) ? Math.round(Wd * (left && right ? 0.24 : 0.28)) : 0;
        var x0 = left ? sideW : 0;
        var cw = Wd - (left ? sideW : 0) - (right ? sideW : 0);
        var rowH = Math.floor((Hd - stripH) / 2);   // stripH = pestaña del menú arriba
        var seats = [], idx = 0, c;
        function cell(n, k) { return [x0 + Math.round(k * cw / n), Math.round(cw / n)]; }
        for (c = 0; c < top; c++) {
            var t = cell(top, c);
            seats.push({ i: idx++, side: "top", x: t[0], y: stripH, w: t[1], h: rowH });
        }
        for (c = 0; c < bot; c++) {
            var b = cell(bot, c);
            seats.push({ i: idx++, side: "bottom", x: b[0], y: rowH + stripH, w: b[1], h: Hd - rowH - stripH });
        }
        if (left) seats.push({ i: idx++, side: "left", x: 0, y: 0, w: sideW, h: Hd });
        if (right) seats.push({ i: idx++, side: "right", x: Wd - sideW, y: 0, w: sideW, h: Hd });
        return { seats: seats, strip: { x: x0, y: 0, w: cw, h: stripH } };
    }

    function setRotate(node, angle) {
        var t = angle ? "rotate(" + angle + "deg)" : "";
        node.style.webkitTransform = t;
        node.style.transform = t;
    }
    // Crea un recuadro girado que ocupa (x, y, w, h). Con 90/270 el contenido
    // se dibuja con ancho y alto intercambiados y luego se gira.
    function placeRotated(parent, x, y, w, h, angle, cls) {
        var rot = angle === 90 || angle === 270;
        var cw = rot ? h : w, ch = rot ? w : h;
        var node = el("div", cls);
        place(node, x + (w - cw) / 2, y + (h - ch) / 2, cw, ch);
        setRotate(node, angle);
        parent.appendChild(node);
        return { node: node, w: cw, h: ch };
    }

    // Dibuja los paneles de jugador; fill(panel, i, w, h) rellena cada uno.
    // forceAngle: si se indica, todos los paneles se orientan igual.
    function layoutBoard(fill, menu, forceAngle) {
        var app = clearApp();
        var g = seatGeometry(currentLayout(), W, H, 0), k;
        // Botón redondo del menú: en el centro de la mesa, entre las dos filas
        var d = menu ? Math.round(Math.min(W, H) * 0.1) : 0;
        var cx = g.strip.x + g.strip.w / 2, cy = Math.floor(H / 2);
        angles = [];
        for (k = 0; k < g.seats.length; k++) {
            var s = g.seats[k];
            var a = forceAngle === undefined ? angleForSide(s.side) : forceAngle;
            angles[s.i] = a;
            var r = placeRotated(app, s.x, s.y, s.w, s.h, a, "panel");
            // Si el botón cae en mitad del borde de este panel, se le deja hueco
            var ins = { top: 0, bottom: 0 };
            if (d && (s.side === "top" || s.side === "bottom") && Math.abs(s.x + s.w / 2 - cx) < s.w / 4) {
                var inner = (s.side === "top") === (a === 180);   // ¿su parte de arriba da al centro?
                ins[inner ? "top" : "bottom"] = d * 0.56;
            }
            fill(r.node, s.i, r.w, r.h, ins);
        }
        if (menu) buildMenuButton(app, cx, cy, d, g.strip, menu);
    }

    // Botón redondo con tres rayas: al tocarlo (o deslizar hacia abajo) se abre el menú
    function buildMenuButton(app, cx, cy, d, rect, labels) {
        var fab = el("div", "mfab"), k;
        place(fab, cx - d / 2, cy - d / 2, d, d);
        fab.style.webkitBorderRadius = px(d / 2);
        fab.style.borderRadius = px(d / 2);
        for (k = 0; k < 3; k++) {
            var bar = el("div", "mbar");
            place(bar, d * 0.27 - 3, d * (0.27 + k * 0.19) - 3, d * 0.46, d * 0.08);
            fab.appendChild(bar);
        }
        fab.onclick = function () { view.menu = true; render(); };
        app.appendChild(fab);
        if (view.menu) buildMenu(app, cx, cy, rect, labels);
    }
    // Cuadro del menú, centrado sobre el botón
    function buildMenu(app, cx, cy, rect, labels) {
        var shade = el("div", "mshade");
        place(shade, 0, 0, W, H);
        shade.onclick = closeMenu;
        app.appendChild(shade);
        var bh = Math.round(Math.min(W, H) * 0.13), pad = Math.round(bh * 0.15);
        var closeH = Math.round(Math.min(W, H) * 0.05);
        var boxW = Math.min(rect.w, W * 0.85), boxH = bh + pad * 2 + closeH + 6;
        var box = el("div", "mbox");
        place(box, cx - boxW / 2, cy - boxH / 2, boxW, boxH);
        var inW = boxW - 6;
        var bw = (inW - pad * (labels.length + 1)) / labels.length, k;
        for (k = 0; k < labels.length; k++) {
            var b = el("div", "mbtn", labels[k].text);
            place(b, pad + k * (bw + pad), pad, bw, bh);
            b.style.lineHeight = px(bh - 6);
            b.style.fontSize = px(Math.min(bh * 0.32, bw / (labels[k].text.length * 0.62)));
            b.onclick = labels[k].fn;
            box.appendChild(b);
        }
        var close = el("div", "mclose", L("close"));
        place(close, 0, bh + pad * 2, inW, closeH);
        close.style.lineHeight = px(closeH);
        close.style.fontSize = px(closeH * 0.55);
        close.onclick = closeMenu;
        box.appendChild(close);
        app.appendChild(box);
    }
    function closeMenu() { view.menu = false; render(); }
    function menuGo(mode) { return function () { view.menu = false; go(mode); }; }

    // Deslizar el dedo hacia abajo (en cualquier sitio del tablero) abre el
    // menú; hacia arriba lo cierra. El Kindle puede mandar eventos táctiles,
    // de ratón o sus propios gestos, así que se escuchan todos.
    function setupSwipe() {
        var y0 = null, x0 = null, done = false;
        function pt(e) {
            var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
            return { x: t.clientX !== undefined ? t.clientX : t.pageX, y: t.clientY !== undefined ? t.clientY : t.pageY };
        }
        var blockUntil = 0;
        function swiped(dir) {
            if (view.mode !== "board") return;
            blockUntil = new Date().getTime() + 600;   // que el gesto no cuente como toque
            if (dir === "down" && !view.menu) { view.menu = true; render(); }
            else if (dir === "up" && view.menu) { closeMenu(); }
        }
        function down(e) { var p = pt(e); if (p.y === undefined) return; x0 = p.x; y0 = p.y; done = false; }
        function move(e) {
            if (y0 === null || done) return;
            var p = pt(e), dy = p.y - y0, dx = p.x - x0;
            if (Math.abs(dy) > H * 0.12 && Math.abs(dy) > Math.abs(dx) * 1.5) {
                done = true;
                swiped(dy > 0 ? "down" : "up");
            }
        }
        function up(e) { move(e); y0 = null; }
        function on(name, fn) { try { document.addEventListener(name, fn, true); } catch (e) {} }
        on("click", function (e) {
            if (new Date().getTime() < blockUntil) { e.stopPropagation(); e.preventDefault(); }
        });
        on("touchstart", down); on("touchmove", move); on("touchend", up);
        on("mousedown", down); on("mousemove", move); on("mouseup", up);
        // Gestos propios del Kindle (si los manda)
        function gesture(e) {
            var d = String(e.direction || (e.detail && e.detail.direction) || e.gestureDirection || "").toLowerCase();
            if (d.indexOf("down") >= 0 || d.indexOf("south") >= 0) swiped("down");
            else if (d.indexOf("up") >= 0 || d.indexOf("north") >= 0) swiped("up");
        }
        on("swipe", gesture); on("flick", gesture); on("gesture", gesture); on("swipedown", function () { swiped("down"); });
        on("swipeup", function () { swiped("up"); });
        try {
            var g = window.kindle && window.kindle.gestures;
            if (g && g.addEventListener) { g.addEventListener("swipe", gesture); g.addEventListener("flick", gesture); }
        } catch (e) {}
    }

    function statusText(i) {
        var p = state.p[i], parts = [], mc = maxCmd(i);
        var reason = lethalReason(i);
        if (reason) parts.push(reason);
        if (starter === i) parts.push(L("starts"));
        if (state.monarch === i) parts.push({ icon: "crown" });
        if (state.initiative === i) parts.push({ icon: "initiative" });
        if (p.poison > 0) parts.push({ icon: "poison", n: p.poison });
        // El daño de comandante solo se ve en la vista de comandante.
        if (p.tax > 0) parts.push({ icon: "tax", n: p.tax });
        return parts;
    }

    // La vida nunca baja de 0. Devuelve lo que realmente ha cambiado.
    function addLife(i, n) {
        var p = state.p[i], old = p.life;
        p.life = Math.max(0, p.life + n);
        return p.life - old;
    }

    function renderBoard() {
        layoutBoard(function (panel, i, w, h, ins) {
            makeCounter(panel, 0, 0, w, h, {
                insetTop: ins.top,
                insetBottom: ins.bottom,
                key: "life" + i,
                value: function () { return state.p[i].life; },
                change: function (n) { return addLife(i, n); },
                status: function () { return statusText(i); },
                lethal: function () { return lethalReason(i); },
                skull: true,
                player: i,
                buttons: [
                    { text: MINUS + "5", fn: function () { counters["life" + i].tap(-5); } },
                    { text: L("commander"), icon: "sword", fn: function () { go("cmd", i); } },
                    { text: L("more"), fn: function () { go("more", i); } },
                    { text: "+5", fn: function () { counters["life" + i].tap(5); } }
                ]
            });
        }, [
            { text: resetArmed ? L("sure") : L("restart"), fn: onReset },
            { text: L("random"), fn: menuGo("dice") },
            { text: L("settings"), fn: menuGo("settings") },
            { text: L("exit"), fn: exitApp }
        ]);
    }

    // ================================================ modo daño de comandante
    // t = jugador que recibe. Su panel muestra su vida; el resto de paneles
    // muestran el daño que el comandante de ese jugador le ha hecho a t.
    function renderCmd() {
        var t = view.cmdTarget;
        layoutBoard(function (panel, j, w, h) {
            if (j === t) {
                makeCounter(panel, 0, 0, w, h, {
                    key: "life" + t,
                    title: function () { return L("yourLife"); },
                    value: function () { return state.p[t].life; },
                    status: function () {
                        return lethalReason(t) || L("tapPanel");
                    },
                    lethal: function () { return lethalReason(t); },
                    skull: true,
                    buttons: [{ text: L("done"), fn: function () { go("board"); } }]
                });
                return;
            }
            var slots = state.p[j].partner ? [0, 1] : [0];
            var sw = w / slots.length, s;
            for (s = 0; s < slots.length; s++) {
                (function (k) {
                    var btns = [];
                    if (k === slots.length - 1) {
                        btns.push({
                            text: state.p[j].partner ? L("removePartner") : L("addPartner"),
                            fn: function () { state.p[j].partner = !state.p[j].partner; save(); renderCmd(); }
                        });
                    } else {
                        btns.push({ text: " ", fn: function () {} });
                    }
                    makeCounter(panel, k * sw, 0, sw, h, {
                        key: "cmd" + t + "_" + j + "_" + k,
                        title: function () {
                            return slots.length > 1 ? (k === 0 ? L("cmdA") : L("cmdB")) : L("theirCmd");
                        },
                        value: function () { return state.p[t].cmd[j][k]; },
                        change: function (n) {
                            var c = state.p[t].cmd[j], old = c[k];
                            c[k] = Math.max(0, c[k] + n);
                            addLife(t, old - c[k]);
                            return c[k] - old;
                        },
                        status: function () {
                            return state.p[t].cmd[j][k] >= CMD_LETHAL ? L("lethal") : L("dealtYou");
                        },
                        lethal: function () { return state.p[t].cmd[j][k] >= CMD_LETHAL ? L("lethal") : ""; },
                        lethalClass: "lethal",
                        after: function () { counters["life" + t].update(); },
                        buttons: btns
                    });
                })(slots[s]);
            }
        }, null, seatAngle(t));   // sin menú: se sale con "Hecho"   // todo orientado hacia quien activó el modo
    }

    // ======================================================= pantallas extra
    // Pantalla completa, girada hacia quien la abre (0, 90, 180 o 270 grados)
    function openOverlay(angle) {
        var app = clearApp();
        return placeRotated(app, 0, 0, W, H, angle || 0, "overlay").node;
    }
    function btn(text, fn, extra) {
        var b = el("div", "obtn" + (extra ? " " + extra : ""), text);
        b.onclick = fn;
        return b;
    }
    function counterRow(table, label, value, onMinus, onPlus, warn) {
        var tr = el("tr", warn ? "warn" : "");
        tr.appendChild(labelTd(label));
        var td1 = el("td", "obtncell"); td1.appendChild(btn(MINUS, onMinus)); tr.appendChild(td1);
        tr.appendChild(el("td", "ovalue", value));
        var td2 = el("td", "obtncell"); td2.appendChild(btn("+", onPlus)); tr.appendChild(td2);
        table.appendChild(tr);
    }
    function choiceRow(table, label, text, fn, on) {
        var tr = el("tr");
        tr.appendChild(labelTd(label));
        var td = el("td", "obtncell");
        td.colSpan = 3;
        td.appendChild(btn(text, fn, on ? "on" : ""));
        tr.appendChild(td);
        table.appendChild(tr);
    }
    function toggleRow(table, label, on, fn) {
        choiceRow(table, label, on ? L("yes") : L("no"), fn, on);
    }

    // Ficha "Más" de un jugador: veneno, impuesto, monarca, iniciativa...
    function renderMore() {
        var i = view.cmdTarget, p = state.p[i];
        var ov = openOverlay(angles[i]);
        var refresh = function () { save(); renderMore(); };

        var head = el("div", "ohead");
        head.appendChild(el("div", "otitle", L("life") + " " + num(p.life)));
        var reason = lethalReason(i);
        if (reason) head.appendChild(el("div", "olethal", reason));
        ov.appendChild(head);

        var t2 = el("table", "otable");
        counterRow(t2, "@poison " + L("poison"), p.poison,
            function () { if (p.poison > 0) { p.poison--; refresh(); } },
            function () { p.poison++; refresh(); },
            p.poison >= POISON_LETHAL);
        counterRow(t2, L("life"), num(p.life),
            function () { addLife(i, -1); refresh(); },
            function () { addLife(i, 1); refresh(); });
        counterRow(t2, "@tax " + L("tax"), p.tax,
            function () { if (p.tax > 0) { p.tax -= 2; refresh(); } },
            function () { p.tax += 2; refresh(); });
        toggleRow(t2, "@crown " + L("monarch"), state.monarch === i, function () {
            state.monarch = state.monarch === i ? -1 : i; refresh();
        });
        toggleRow(t2, "@initiative " + L("initiative"), state.initiative === i, function () {
            state.initiative = state.initiative === i ? -1 : i; refresh();
        });
        toggleRow(t2, L("hasPartner"), p.partner, function () {
            p.partner = !p.partner; refresh();
        });
        toggleRow(t2, L("eliminated"), p.dead, function () { p.dead = !p.dead; refresh(); });
        ov.appendChild(t2);

        ov.appendChild(btn(L("back"), function () { go("board"); }, "back"));
    }

    function rnd(n) { return Math.floor(Math.random() * n) + 1; }

    // Orden de la mesa en sentido horario (visto desde arriba, como el orden
    // de turnos): abajo de derecha a izquierda, lateral izquierdo, arriba de
    // izquierda a derecha y lateral derecho.
    function seatOrder() {
        var l = currentLayout(), order = [], k;
        var topStart = 0, botStart = l[0], leftIdx = l[0] + l[1];
        for (k = l[1] - 1; k >= 0; k--) order.push(botStart + k);
        if (l[2]) order.push(leftIdx);
        for (k = 0; k < l[0]; k++) order.push(topStart + k);
        if (l[3]) order.push(leftIdx + (l[2] ? 1 : 0));
        return order;
    }

    // Sorteo: el panel iluminado va pasando por la mesa y frena hasta pararse.
    function spinStarter() {
        if (spinTimer) clearTimeout(spinTimer);
        var order = seatOrder(), n = order.length;
        var win = rnd(n) - 1;
        var steps = 2 * n + win, k = 0;
        if (steps < 8) steps += n;
        starter = -1;
        function refresh(i) { if (i >= 0 && counters["life" + i]) counters["life" + i].update(); }
        function tick() {
            if (view.mode !== "board") { picking = -1; spinTimer = null; return; }
            var prev = picking;
            picking = order[k % n];
            refresh(prev); refresh(picking);
            if (k >= steps) {
                starter = picking;
                picking = -1;
                spinTimer = null;
                refresh(starter);
                return;
            }
            k++;
            var f = k / steps;
            spinTimer = setTimeout(tick, 110 + f * f * 650);
        }
        tick();
    }

    function renderDice() {
        var ov = openOverlay(false);
        ov.appendChild(el("div", "otitle center", L("randomTitle")));
        ov.appendChild(el("div", "dresult", diceResult || "—"));
        ov.appendChild(el("div", "ddetail", diceDetail || " "));
        var t = el("table", "otable dgrid");
        var tr = el("tr");
        function cell(text, fn) {
            var td = el("td", "obtncell");
            td.appendChild(btn(text, function () { fn(); renderDice(); }, "big"));
            tr.appendChild(td);
        }
        // "¿Quién empieza?" vuelve al tablero y marca el panel elegido
        var td0 = el("td", "obtncell");
        td0.appendChild(btn(L("whoStarts"), function () {
            go("board");
            spinStarter();
        }, "big"));
        tr.appendChild(td0);
        cell("d20", function () { diceResult = String(rnd(20)); diceDetail = "d20"; });
        cell("d6", function () { diceResult = String(rnd(6)); diceDetail = "d6"; });
        cell(L("coin"), function () { diceResult = rnd(2) === 1 ? L("heads") : L("tails"); diceDetail = L("coin"); });
        t.appendChild(tr);
        ov.appendChild(t);
        ov.appendChild(btn(L("back"), function () { go("board"); }, "back"));
    }

    function renderSettings() {
        var ov = openOverlay(false);
        ov.appendChild(el("div", "otitle center", L("settings")));
        var t = el("table", "otable");
        choiceRow(t, L("playersLayout"), state.players + " " + L("players") + " ▸", function () {
            go("players");
        });
        choiceRow(t, L("startLife"), String(state.start), function () {
            var idx = 0, k;
            for (k = 0; k < LIFE_OPTIONS.length; k++) if (LIFE_OPTIONS[k] === state.start) idx = k;
            state.start = LIFE_OPTIONS[(idx + 1) % LIFE_OPTIONS.length];
            resetGame(); renderSettings();
        });
        choiceRow(t, L("screen"), state.orient === "landscape" ? L("landscape") : L("portrait"), function () {
            state.orient = state.orient === "landscape" ? "portrait" : "landscape";
            save(); applyOrientation();
        });
        toggleRow(t, L("flipTop"), state.flip, function () {
            state.flip = !state.flip; save(); renderSettings();
        });
        choiceRow(t, "Language / Idioma", state.lang === "es" ? "Español" : "English", function () {
            state.lang = state.lang === "es" ? "en" : "es"; save(); renderSettings();
        });
        ov.appendChild(t);
        ov.appendChild(btn(L("back"), function () { go("board"); }, "back"));
    }

    // Pantalla para elegir nº de jugadores y disposición, con dibujos de cada mesa
    function renderPlayers() {
        var ov = openOverlay(false);
        ov.appendChild(el("div", "otitle center", L("playersLayout")));
        var note = el("div", "ddetail", L("layoutNote"));
        ov.appendChild(note);

        var area = el("div", "lparea");
        ov.appendChild(area);
        var pad = Math.min(W, H) * 0.03;
        var areaTop = H * 0.2, areaH = H - areaTop - H * 0.14;
        place(area, pad, areaTop, W - 2 * pad, areaH);

        var counts = [2, 3, 4, 5, 6];
        var rowH = areaH / counts.length;
        var labelW = (W - 2 * pad) * 0.2;
        var tileH = rowH * 0.82;
        var tileW = tileH * (W / H);
        var cur = currentLayout(), r, v;

        for (r = 0; r < counts.length; r++) {
            var n = counts[r];
            var lab = el("div", "lplabel", n + " " + L("players"));
            place(lab, 0, r * rowH, labelW, rowH);
            lab.style.lineHeight = px(rowH);
            area.appendChild(lab);
            for (v = 0; v < LAYOUTS[n].length; v++) {
                (function (n, l, x, y) {
                    var sel = state.players === n && cur[0] === l[0] && cur[1] === l[1] &&
                        cur[2] === (l[2] || 0) && cur[3] === (l[3] || 0);
                    var tile = el("div", "lptile" + (sel ? " sel" : ""));
                    place(tile, x, y, tileW, tileH);
                    drawMiniTable(tile, l, tileW, tileH, sel ? 6 : 2);
                    tile.onclick = function () {
                        state.players = n;
                        state.layout = l;
                        state.p = [];
                        resetGame();
                        go("board");
                    };
                    area.appendChild(tile);
                })(n, LAYOUTS[n][v], labelW + v * (tileW + pad), r * rowH + (rowH - tileH) / 2);
            }
        }
        ov.appendChild(btn(L("back"), function () { go("settings"); }, "back bottom"));
    }

    // Dibujo en miniatura de una mesa, con la misma geometría que el tablero
    // border: grosor del borde del recuadro (el contenido va dentro de él)
    function drawMiniTable(tile, l, w, h, border) {
        var b = 2;
        var iw = w - 2 * border - 2 * b, ih = h - 2 * border - 2 * b;
        var g = seatGeometry(l, iw, ih, 0), k;
        for (k = 0; k < g.seats.length; k++) {
            var s = g.seats[k];
            var extra = s.side === "top" && state.flip ? " top" :
                        (s.side === "left" || s.side === "right") ? " side" : "";
            var cell = el("div", "lpcell" + extra);
            place(cell, b + s.x, b + s.y, s.w, s.h);
            tile.appendChild(cell);
        }
        // Punto del botón de menú, en el centro de la mesa
        var dd = Math.round(ih * 0.2);
        var st = el("div", "lpdot");
        place(st, b + g.strip.x + g.strip.w / 2 - dd / 2, b + Math.floor(ih / 2) - dd / 2, dd, dd);
        st.style.webkitBorderRadius = px(dd / 2);
        st.style.borderRadius = px(dd / 2);
        tile.appendChild(st);
    }

    // ================================================================ navegación
    function go(mode, i) {
        view.mode = mode;
        if (i !== undefined) view.cmdTarget = i;
        render();
    }
    function render() {
        measure();
        if (view.mode === "cmd") renderCmd();
        else if (view.mode === "more") renderMore();
        else if (view.mode === "dice") renderDice();
        else if (view.mode === "settings") renderSettings();
        else if (view.mode === "players") renderPlayers();
        else renderBoard();
    }

    function onReset() {
        if (!resetArmed) {
            resetArmed = true;
            render();
            resetTimer = setTimeout(function () { resetArmed = false; if (view.mode === "board") render(); }, 3000);
            return;
        }
        if (resetTimer) clearTimeout(resetTimer);
        resetArmed = false;
        view.menu = false;
        resetGame();
        render();
        spinStarter();   // partida nueva: sortear quién empieza
    }

    // =========================================================== Kindle
    function setupChrome() {
        if (PREVIEW) return;
        try {
            window.kindle.messaging.sendMessage("com.lab126.chromebar", "configureChrome", {
                appId: APP_ID,
                topNavBar: { template: "blank" }
            });
        } catch (e) {}
    }
    function applyOrientation() {
        if (PREVIEW) { PREVIEW.setOrientation(state.orient); render(); return; }
        render();
        // Pedir el giro después de dibujar, para que un fallo aquí no deje la pantalla en blanco
        setTimeout(function () {
            try {
                if (window.kindle && window.kindle.dev && window.kindle.dev.setOrientation) {
                    window.kindle.dev.setOrientation(state.orient);
                }
            } catch (e) { showError("setOrientation: " + e); }
            // el Kindle tarda un poco en girar: volver a medir y dibujar
            setTimeout(safeRender, 600);
            setTimeout(safeRender, 2000);
        }, 300);
    }
    function safeRender() {
        try { render(); } catch (e) { showError(e); }
    }
    function showError(e) {
        try {
            var d = document.createElement("div");
            d.className = "errbox";
            d.appendChild(document.createTextNode("Error: " + (e && e.message ? e.message : e) +
                (e && e.line ? " (line " + e.line + ")" : "")));
            document.body.appendChild(d);
        } catch (x) {}
    }
    function exitApp() {
        if (PREVIEW) { PREVIEW.exit(); return; }
        try { window.kindle.appmgr.back(); } catch (e) {}
    }

    // ================================================================ inicio
    try {
        applyOrientation();          // dibuja el tablero y luego pide el giro
        setupSwipe();
    } catch (e) { showError(e); }
    setTimeout(function () {
        try { setupChrome(); } catch (e) { showError("chrome: " + e); }
    }, 200);

    if (window.kindle && window.kindle.appmgr) {
        window.kindle.appmgr.ongo = function () {
            try { setupChrome(); applyOrientation(); } catch (e) { showError(e); }
        };
    }
    var lastW = 0, lastH = 0;
    function onResize() {
        var host = root().parentNode;
        var w = PREVIEW ? host.clientWidth : window.innerWidth;
        var h = PREVIEW ? host.clientHeight : window.innerHeight;
        if (w !== lastW || h !== lastH) { lastW = w; lastH = h; render(); }
    }
    window.onresize = onResize;
    if (PREVIEW) PREVIEW.onResize = onResize;
})();
