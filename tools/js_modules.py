"""The ES modules of the site (WEB-014, docs/plan-modules-es.md), for tools/build_site.py.

A module is a file of src/js/modules/ (plus the generated src/js/30-talents-data.js). It is
loaded by the browser on its own and is NOT part of the big block of app.js, so:

- it may use only what it declares or imports;
- app.js imports every name it exports (`import { … } from './src/js/modules/x.js';`),
  so the rest of the site keeps calling those names as before;
- no file of the block may give a new value to one of those names (an import is read-only).

`check()` enforces the first and last rules with a light reading of the code (comments and
strings removed, then words compared). It is not a full JavaScript parser: it can raise a false
alarm (rename the local variable) but it catches the usual mistake, a module that still calls a
function of the block.
"""

from __future__ import annotations

import re
from pathlib import Path

IDENT = r"[A-Za-z_$][\w$]*"
REGEX_BEFORE = set("(,=:[!&|?{};+-*%<>~^") | {""}
REGEX_WORDS = {"return", "typeof", "case", "do", "else", "in", "of", "void", "yield", "await", "delete", "new"}


def strip(js: str) -> str:
    """The code with comments, strings and regular expressions replaced by spaces.

    The ${…} parts of template strings are kept: they are code.
    """
    out: list[str] = []
    i, n = 0, len(js)
    stack: list[int] = []  # brace depth at each open ${ of a template string
    depth = 0

    def last_token() -> str:
        k = len(out) - 1
        while k >= 0 and out[k].isspace():
            k -= 1
        if k < 0:
            return ""
        if re.match(r"[\w$]", out[k]):
            j = k
            while j >= 0 and re.match(r"[\w$]", out[j]):
                j -= 1
            return "".join(out[j + 1 : k + 1])
        return out[k]

    def template(i: int) -> int:
        """Skip template text from i (just after ` or }) to the closing ` or the next ${."""
        while i < n:
            c = js[i]
            if c == "\\":
                out.append("  ")
                i += 2
            elif c == "`":
                out.append("`")
                return i + 1
            elif c == "$" and js.startswith("${", i):
                out.append("  ")  # the ${ … } parts are code: kept, their braces blanked
                stack.append(depth)
                return i + 2
            else:
                out.append("\n" if c == "\n" else " ")
                i += 1
        return i

    while i < n:
        c = js[i]
        if js.startswith("//", i):
            j = js.find("\n", i)
            j = n if j < 0 else j
            out.append(" " * (j - i))
            i = j
        elif js.startswith("/*", i):
            j = js.find("*/", i + 2)
            j = n if j < 0 else j + 2
            out.append("".join("\n" if ch == "\n" else " " for ch in js[i:j]))
            i = j
        elif c in "'\"":
            j = i + 1
            while j < n and js[j] != c:
                j += 2 if js[j] == "\\" else 1
            out.append(c + " " * (j - i - 1) + c)
            i = j + 1
        elif c == "`":
            out.append("`")
            i = template(i + 1)
        elif c == "/" and (last_token() in REGEX_BEFORE or last_token() in REGEX_WORDS):
            j, cls = i + 1, False
            while j < n and (cls or js[j] != "/") and js[j] != "\n":
                if js[j] == "\\":
                    j += 1
                elif js[j] == "[":
                    cls = True
                elif js[j] == "]":
                    cls = False
                j += 1
            j += 1
            while j < n and re.match(r"[a-z]", js[j]):
                j += 1
            out.append(" " * (j - i))
            i = j
        elif c == "{":
            depth += 1
            out.append(c)
            i += 1
        elif c == "}":
            if stack and stack[-1] == depth:
                stack.pop()
                out.append(" ")
                i = template(i + 1)
            else:
                depth -= 1
                out.append(c)
                i += 1
        else:
            out.append(c)
            i += 1
    return "".join(out)


def exports(js: str) -> list[str]:
    """The names a module exports, in order."""
    code = strip(js)
    names: list[str] = []
    for m in re.finditer(rf"^export\s+(?:async\s+)?(?:function\s*\*?|class)\s+({IDENT})", code, re.M):
        names.append(m.group(1))
    for m in re.finditer(r"^export\s*\{([^}]*)\}", code, re.M):
        for part in m.group(1).split(","):
            part = part.strip()
            if part:
                names.append(part.split(" as ")[-1].strip())
    for m in re.finditer(r"^export\s+(?:const|let|var)\s+", code, re.M):
        # every declarator of the statement, at bracket depth 0, until its ';'
        i, depth, want = m.end(), 0, True
        while i < len(code):
            ch = code[i]
            if want:
                w = re.match(IDENT, code[i:])
                if w:
                    names.append(w.group(0))
                    i += len(w.group(0))
                    want = False
                    continue
                if not ch.isspace():
                    want = False
            if ch in "([{":
                depth += 1
            elif ch in ")]}":
                depth -= 1
            elif depth == 0 and ch == ",":
                want = True
            elif depth == 0 and ch == ";":
                break
            i += 1
    return sorted(set(names), key=names.index)


def block_names(files: list[Path]) -> set[str]:
    """Names declared at the top level of the block files (by their formatted shape)."""
    names: set[str] = set()
    for f in files:
        code = strip(f.read_text(encoding="utf-8"))
        open_decl = False
        for line in code.split("\n"):
            m = re.match(rf"(?:async\s+)?(?:function\s*\*?|class)\s+({IDENT})", line)
            if m:
                names.add(m.group(1))
            m = re.match(rf"(?:const|let|var)\s+({IDENT})", line)
            if m:
                names.add(m.group(1))
                open_decl = line.rstrip().endswith(",")
                continue
            if open_decl:
                m = re.match(rf"  ({IDENT})\s*=(?!=)", line)
                if m:
                    names.add(m.group(1))
                if line and not line.startswith(" "):
                    open_decl = False
                elif line.rstrip().endswith(";"):
                    open_decl = False
    return names


def module_problems(path: Path, block: set[str]) -> list[str]:
    """Names of the block that this module uses without declaring or importing them."""
    code = strip(path.read_text(encoding="utf-8"))
    own = declared(code)
    used = set()
    for m in re.finditer(rf"(?<![\w$.])({IDENT})(?![\w$])", code):
        after = code[m.end() : m.end() + 3].lstrip()
        before = code[: m.start()].rstrip()[-1:]
        if after.startswith(":") and before in ("{", ","):
            continue  # key of an object literal
        used.add(m.group(1))
    return sorted((used & block) - own)


def declared(code: str) -> set[str]:
    """Every name the (stripped) code declares itself: variables, functions, parameters, imports."""
    own: set[str] = set()
    for m in re.finditer(rf"\b(?:function\s*\*?|class|const|let|var)\s+({IDENT})", code):
        own.add(m.group(1))
    for m in re.finditer(rf",\s*\n\s*({IDENT})\s*=(?![=>])", code):
        own.add(m.group(1))  # next declarator of a multi-line const/let/var
    for m in re.finditer(r"\b(?:const|let|var)\s*[\[{]([^=;]*)[\]}]\s*=", code):
        own.update(re.findall(IDENT, m.group(1)))
    for m in re.finditer(r"\(([^()]*)\)\s*(?:=>|\{)", code):
        own.update(re.findall(IDENT, m.group(1)))
    for m in re.finditer(rf"({IDENT})\s*=>", code):
        own.add(m.group(1))
    for m in re.finditer(r"\bimport\s*\{([^}]*)\}", code):
        own.update(p.split(" as ")[-1].strip() for p in m.group(1).split(",") if p.strip())
    return own


def reassigned(files: list[Path], names: set[str]) -> list[str]:
    """'file: name' for every assignment, in the block, to a name a module exports."""
    found = []
    for f in files:
        code = strip(f.read_text(encoding="utf-8"))
        # a name the file also declares for itself (local variable, parameter) is that local one:
        # those files are left to the browser, which refuses the assignment (strict mode, smoke test)
        local = declared(code)
        for m in re.finditer(rf"(?<![\w$.])({IDENT})\s*(?:[-+*/%&|^]|\*\*|<<|>>>?|\?\?|&&|\|\|)?=(?![=>])", code):
            if m.group(1) in names and m.group(1) not in local:
                found.append(f"{f.name}: {m.group(1)}")
        for m in re.finditer(rf"(?:\+\+|--)\s*({IDENT})|(?<![\w$.])({IDENT})\s*(?:\+\+|--)", code):
            name = m.group(1) or m.group(2)
            if name in names and name not in local:
                found.append(f"{f.name}: {name}")
    return found


def check(modules: list[Path], block_files: list[Path], extra_block: set[str]) -> list[str]:
    """Problems that would break the site once loaded as modules (empty list = fine)."""
    block = block_names(block_files) | extra_block
    problems = []
    exported: set[str] = set()
    by_module = {m: exports(m.read_text(encoding="utf-8")) for m in modules}
    for names in by_module.values():
        exported.update(names)
    for m, names in by_module.items():
        clash = sorted(set(names) & block)
        if clash:
            problems.append(f"{m.name} exports names the block declares again: {', '.join(clash)}")
        # the names of app.js: the block's and the other modules' (to be imported, never used as globals)
        missing = module_problems(m, (block | exported) - set(names))
        if missing:
            problems.append(f"{m.name} uses names of app.js or of another module it does not import: {', '.join(missing)}")
    for r in reassigned(block_files, exported):
        problems.append(f"{r} is given a new value, but it comes from a module (read-only)")
    return problems
