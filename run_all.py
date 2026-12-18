"""One command for everything:  python3 run_all.py            (reads filings/*.mhtml)
Steps: .mhtml -> txt -> model -> out/*.csv -> docs/index.html (dashboard).  Works on macOS/Linux/Windows."""
import argparse, glob, os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here); sys.path.insert(0, here)
ap = argparse.ArgumentParser()
ap.add_argument("--filings", default="filings", help="folder with *.mhtml (or put .txt files straight into txt/)")
ap.add_argument("--txt", default="txt"); ap.add_argument("--out", default="out")
ap.add_argument("--seeds", default="core", choices=["core", "full"])
ap.add_argument("--full", action="store_true", help="score whole filing, not only Items 1, 1A, 7")
a = ap.parse_args()

if glob.glob(os.path.join(a.filings, "*.mhtml")):
    import mh2txt; print("1/3 converting filings"); mh2txt.convert_dir(a.filings, a.txt)
elif not glob.glob(os.path.join(a.txt, "*.txt")):
    sys.exit(f"No .mhtml files in '{a.filings}/' and no .txt files in '{a.txt}/'. Put your filings in '{a.filings}/' and run again.")
print("2/3 running model")
cmd = [sys.executable, "run_pipeline.py", "--txt", a.txt, "--out", a.out, "--seeds", a.seeds] + (["--full"] if a.full else [])
subprocess.run(cmd, check=True)
print("3/3 building dashboard")
subprocess.run([sys.executable, "build_dashboard.py", "--out", a.out, "--seeds", a.seeds], check=True)
print("\nDone. Open docs/index.html in your browser.")
