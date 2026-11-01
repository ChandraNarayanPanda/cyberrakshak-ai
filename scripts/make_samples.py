import os, sys
from PIL import Image, ImageDraw, ImageFont

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)


def font(size, bold=False):
    names = ["arialbd.ttf", "arial.ttf"] if bold else ["arial.ttf"]
    names += ["DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"]
    for n in names:
        try:
            return ImageFont.truetype(n, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


def wrap(draw, text, fnt, width):
    lines, cur = [], ""
    for word in text.split():
        trial = (cur + " " + word).strip()
        if draw.textlength(trial, font=fnt) <= width:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    lines.append(cur)
    return lines


def chat(path, title, messages):
    W, pad, fs = 900, 28, 30
    f, fb = font(fs), font(34, True)
    probe = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    blocks = [wrap(probe, m, f, W - 2 * pad - 70) for m in messages]
    H = 110 + sum(len(b) * (fs + 12) + 44 for b in blocks) + 30
    img = Image.new("RGB", (W, H), (236, 229, 221))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, W, 90), fill=(18, 64, 74))
    d.text((pad, 24), title, fill=(255, 255, 255), font=fb)
    y = 110
    for block in blocks:
        h = len(block) * (fs + 12) + 24
        d.rounded_rectangle((pad, y, W - pad - 20, y + h), radius=22, fill=(255, 255, 255))
        for i, line in enumerate(block):
            d.text((pad + 24, y + 12 + i * (fs + 12)), line, fill=(25, 25, 25), font=f)
        y += h + 20
    img.save(os.path.join(OUT, path))


chat("sample-fake-offer-chat.png", "HR Recruitment", [
    "Congratulations! You are selected for the Data Entry Intern position.",
    "Earn Rs 25000 per week working from home. No interview needed.",
    "Pay a registration fee of Rs 999 to confirm your seat. Your interview will be on Telegram.",
    "Reply immediately, seats are limited.",
])
chat("sample-kyc-sms.png", "Bank Alert", [
    "Dear customer, your KYC has expired and your account will be blocked today.",
    "Update now: https://sbi-kyc-update.top/login",
    "Share your OTP with our agent to avoid arrest.",
])
chat("sample-normal-chat.png", "Riya", [
    "Hi, are we still meeting for lunch tomorrow at 1 pm?",
    "Yes, see you at the cafe near college. I will bring the notes.",
])
print("Saved:", sorted(os.listdir(OUT)))
