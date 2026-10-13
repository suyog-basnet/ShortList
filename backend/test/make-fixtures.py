"""Generates PDF fixtures used by smoke.mjs: a text resume, a scanned (image-only) resume, a job description."""
import sys, os
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from PIL import Image, ImageDraw, ImageFont

out = sys.argv[1] if len(sys.argv) > 1 else "fixtures"
os.makedirs(out, exist_ok=True)

RESUME = [
  "Jane Doe", "jane.doe@example.com | +1 555 0100 | github.com/janedoe", "",
  "SUMMARY",
  "Backend engineer with 2 years of experience building REST APIs in Python and Node.js.",
  "", "EXPERIENCE",
  "Software Engineer Intern, Nimbus Systems (2024 - 2025)",
  "- Worked on the order service using Python, Flask and PostgreSQL.",
  "- Helped with backend development tasks and wrote unit tests with pytest.",
  "- Developed a REST API used by 3 internal teams; reduced p95 latency by 30 percent.",
  "", "PROJECTS",
  "- Developed a sorting visualizer in JavaScript used by 500 students.",
  "- Developed a chat application with WebSockets and Redis.",
  "", "EDUCATION", "BSc Computer Engineering, Tribhuvan University (2020 - 2024)",
  "", "SKILLS", "Python, JavaScript, TypeScript, PostgreSQL, Git, REST APIs, Docker basics",
]

def text_pdf(path, lines):
    c = canvas.Canvas(path, pagesize=letter)
    y = 750
    for line in lines:
        c.setFont("Helvetica-Bold" if line.isupper() and line else "Helvetica", 11)
        c.drawString(60, y, line); y -= 18
    c.save()

text_pdf(f"{out}/resume.pdf", RESUME)

JD = [
  "Backend Engineer Intern - Nimbus Systems", "",
  "About the role", "You will build and operate backend services used by thousands of customers.",
  "Requirements", "- Strong Python and REST API design skills",
  "- Experience with PostgreSQL and Docker", "- Familiarity with CI/CD pipelines and AWS",
  "- Bachelor's degree in Computer Science or related field",
  "- Good communication and collaboration skills",
]
text_pdf(f"{out}/job.pdf", JD)

# Scanned resume: render the text to an image and embed ONLY the image (no text layer).
img = Image.new("RGB", (1700, 2200), "white")
d = ImageDraw.Draw(img)
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 38)
except Exception:
    font = ImageFont.load_default()
y = 120
for line in RESUME:
    d.text((120, y), line, fill="black", font=font); y += 70
img.save(f"{out}/scanned.pdf", "PDF", resolution=200.0)

# Not a PDF, disguised as one (wrong magic bytes)
open(f"{out}/fake.pdf", "wb").write(b"MZ this is definitely not a pdf" + os.urandom(64))
# Oversized PDF (> 5 MB limit)
with open(f"{out}/big.pdf", "wb") as f:
    f.write(b"%PDF-1.4\n" + os.urandom(6 * 1024 * 1024))
print("fixtures written to", out)
