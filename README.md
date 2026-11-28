<div align="center">

# 📝 Dynamic Resume Builder

### Create your professional resume in real time

*Type on the left, watch your resume build itself on the right. No sign-up, no install, and your progress is saved automatically.*

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)

<img src="image.png" alt="Dynamic Resume Builder" width="820" />

</div>

---

## ✨ Features

* ⚡ **Live preview** – Name, email, phone and summary appear on the resume as you type
* 🔤 **Profile badge** – Your initial is shown in the header circle automatically
* 🧩 **Skills** – Add as many skills as you like; they show up as tags on the resume
* 💼 **Experience** – Add each job with company, role and duration
* 💾 **Auto-save** – Everything is stored in your browser (`localStorage`) and restored when you come back
* ✅ **Validation** – Friendly prompts when a required field is missing
* 📱 **Responsive** – The form and preview stack on smaller screens

---

## 🛠️ Tech Stack

* **HTML5** – Form and resume layout
* **CSS3** – Gradient header, cards and responsive grid
* **JavaScript (Vanilla JS)** – Live preview, dynamic lists and saving

---

## 📁 Project Structure

```
Dynamic-resume-builder/
│── index.html     # Form and resume preview
│── style.css      # Styling and responsive layout
│── script.js      # Live preview, skills, experience, localStorage
│── image.png      # Screenshot
│── README.md
```

---

## 🚀 Key Functionalities

### ⚡ Real-time preview

* One `updatePreview()` function keeps every field in sync with the resume
* Placeholder text is shown until you fill a field in

### 🧩 Dynamic sections

* Skills and experience are kept in arrays and re-rendered whenever you add one
* Empty entries are rejected with a clear message

### 💾 Persistence

* Every change is saved to `localStorage`
* On page load, your saved resume is restored automatically

---

## ⚙️ How to Run

1. Clone the repository:

```bash
git clone https://github.com/ekansh2010/Dynamic-resume-builder.git
```

2. Open the project folder:

```bash
cd Dynamic-resume-builder
```

3. Run the project:

* Simply open `index.html` in your browser

---

## 🔮 Future Improvements

* Download the resume as a PDF
* Multiple templates and colour themes
* Education and projects sections

---

## 👤 Author

**Ekansh Singh**

* GitHub: [@ekansh2010](https://github.com/ekansh2010)
* LinkedIn: [ekansh-singh](https://www.linkedin.com/in/ekansh-singh-005887289/)
