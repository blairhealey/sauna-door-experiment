"""Generate the four replay caches without requiring third-party packages."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

def prepare(case):
    name, direction = case
    outputs = [Path(name + ext) for ext in (".bin", ".csv")]
    if all(p.exists() and p.stat().st_mtime >= Path("flow.cpp").stat().st_mtime
           for p in outputs) and outputs[0].stat().st_size == 22130940:
        return
    args = ["./flow", name, direction, "15"]
    if name.startswith("Vent"):
        args.extend("150 72 1 3 1 90 32 80 60 6 6 3 .15 6 .5".split())
    print("Simulating", name, flush=True)
    with TemporaryDirectory(dir=".") as tmp:
        args[0] = str(Path("flow").resolve())
        run(args, cwd=tmp, check=True)
        for path in outputs:
            (Path(tmp) / path).replace(path)

if __name__ == "__main__":
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(prepare, [("In", "1"), ("Out", "-1"),
                                ("VentIn", "1"), ("VentOut", "-1")]))
