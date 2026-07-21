PBL_DAA - Flask Chess Engine

Overview

This repository contains a simple Flask-based chess application located in the `finalexpdaa/` directory. The server provides endpoints for player moves, a basic minimax-based bot move, legal-moves lookup, and game reset. Static files and templates are in `finalexpdaa/static` and `finalexpdaa/template`.

Requirements

- Python 3.8+
- pip

Recommended Python packages (install with pip):

pip install Flask Flask-Cors python-chess

Run (development)

1. Open a terminal and change to the project folder:
   cd "C:\Users\aksha\Desktop\PBL_DAA\finalexpdaa"

2. Run the Flask app:
   python main.py

3. Open the app in your browser at:
   http://127.0.0.1:5000/

Notes and safety

- Removed macOS metadata files (__MACOSX) and .DS_Store — these are safe to delete and do not affect the application.
- .gitignore added to avoid committing editor, environment, build, and OS-specific files.
- If you use a virtual environment, create it in the project root or a folder named `.venv` and it will be ignored by .gitignore.

Project structure (relevant files)

finalexpdaa/
  - main.py       # Flask application
  - static/       # static assets
  - template/     # HTML templates

If you'd like, can also:
- Create a requirements.txt with pinned versions
- Add a simple script or batch file to start the app
- Run a quick dependency install and verify the app starts

If anything should be preserved (e.g., certain log files or generated data), tell me before I remove them.