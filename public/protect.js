(function () {
  "use strict";

  document.addEventListener(
    "keydown",
    function (e) {
      const allowedKeys = [
        "Tab",
        "Enter",
        "Escape",
        "Backspace",
        "Delete",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Home",
        "End",
        "PageUp",
        "PageDown",
        "0",
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9",
        "a",
        "b",
        "c",
        "d",
        "e",
        "f",
        "g",
        "h",
        "i",
        "j",
        "k",
        "l",
        "m",
        "n",
        "o",
        "p",
        "q",
        "r",
        "s",
        "t",
        "u",
        "v",
        "w",
        "x",
        "y",
        "z",
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "I",
        "J",
        "K",
        "L",
        "M",
        "N",
        "O",
        "P",
        "Q",
        "R",
        "S",
        "T",
        "U",
        "V",
        "W",
        "X",
        "Y",
        "Z",
        "@",
        ".",
        "-",
        "_",
        "+",
        "=",
        "(",
        ")",
        " ",
        "/",
      ];

      if (e.key.startsWith("F") && !isNaN(e.key.slice(1))) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      if (e.ctrlKey || e.altKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      const blockedSpecialKeys = [
        "PrintScreen",
        "ScrollLock",
        "Pause",
        "Insert",
        "ContextMenu",
        "F1",
        "F2",
        "F3",
        "F4",
        "F5",
        "F6",
        "F7",
        "F8",
        "F9",
        "F10",
        "F11",
        "F12",
      ];

      if (blockedSpecialKeys.includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    },
    true,
  );

  document.addEventListener(
    "contextmenu",
    function (e) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    },
    true,
  );

  document.addEventListener(
    "selectstart",
    function (e) {
      if (!e.target.matches("input, textarea")) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    },
    true,
  );

  document.addEventListener(
    "copy",
    function (e) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    },
    true,
  );

  console.log("🔒 Защита активирована");
})();
