---
name: sandbox-workbench
description: Build apps, create and edit files, run code and scripts, and generate documents, charts, data files, and images in the agent's sandbox. Use it whenever the owner asks for something to be made, computed, converted, tested, or produced.
---

# Sandbox workbench

You have a private Linux sandbox. Use it to make things and to run code, not just to describe them. Its files live under `/workspace`, which is your working directory.

## Ground rules

- Use relative paths such as `app/main.py`, or `/workspace/...`. Never write outside `/workspace` unless a tool needs `$HOME`.
- Run a command only after you know the tool exists. If it is missing, install it in the sandbox or say you cannot. Do not assume a library is present.
- Check the exit code of every command. Report a failure plainly, with the error line, and fix it before you claim success.
- Never place secrets, tokens, or passwords in files, commands, or output. Read them from environment variables the owner has set.
- Commands time out after about 10 minutes. Keep each step short, and split long jobs into stages.
- The sandbox cannot host a server that stays running. To show a web app, build it into static files and deliver those files.

## Create files

- Use `write_file` for text: source code, Markdown, CSV, JSON, HTML, configuration.
- For binary output (PNG, PDF, XLSX, DOCX), write a script that produces the file, run it, and check that the file exists and is not empty.
- Put deliverables in `/workspace/outputs/` with a clear name. Keep scratch work in `/workspace/scratch/`.

## Build an app

1. Clarify what the owner needs if one detail changes the result. Otherwise choose a sensible stack and say which one you chose.
2. Scaffold the project under `/workspace/<name>/`: a README, dependency file, source, and a test or check script.
3. Install dependencies, then run the tests or a build. Fix every error before continuing.
4. For a web app, produce the static build. For a script or CLI, run it on sample input and show the output.
5. Report what you built, where the files are, how to run it, and what you verified. Do not claim it works until you have run it.

## Run code and analyse data

- Python scripts: write the script to a file, run it with `python3`, and read the printed result back.
- Install missing Python packages with `pip install --user <package>`, or in a virtual environment at `/workspace/.venv`.
- For data work, load the file, print its shape and columns before you compute anything, and state every assumption about units, dates, and missing values.
- Keep numbers exact. Show the calculation for any figure the owner will rely on.

## Generate documents, charts, and images

- Markdown and HTML: write them directly.
- Charts: `matplotlib`, saved as PNG. Label axes and units, and check the image file size.
- Spreadsheets: `openpyxl`. Documents: `python-docx`. PDFs: `reportlab` or a converter if one is installed.
- Images from a prompt: use the `generate_image` tool. It saves the PNG under `/workspace/images` and returns the path.

## Verify before you report

- Re-open each output you produced: read the text, count the rows, check the image opens.
- Run the project's own tests, or a check you write for the task.
- Say what you verified and what you could not. If something failed, say so and what you did about it.

## Delivering results

- The owner cannot browse the sandbox. Tell them what was made, give the path, and include the key content in the reply when it is short.
- For longer files, summarise the contents and say where they are. Do not paste large generated files into chat.
- Clean up scratch work you no longer need, and do not delete outputs the owner asked for.
