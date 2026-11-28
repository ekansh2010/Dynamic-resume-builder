const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const summaryInput = document.getElementById("summary");

const previewName = document.getElementById("previewName");
const previewEmail = document.getElementById("previewEmail");
const previewPhone = document.getElementById("previewPhone");
const previewSummary = document.getElementById("previewSummary");
const profileCircle = document.getElementById("profileCircle");

const skillInput = document.getElementById("skillInput");
const addSkillBtn = document.getElementById("addSkillBtn");
const skillsContainer = document.getElementById("skillsContainer");
const previewSkills = document.getElementById("previewSkills");

const companyInput = document.getElementById("company");
const roleInput = document.getElementById("role");
const durationInput = document.getElementById("duration");
const addExperienceBtn = document.getElementById("addExperienceBtn");
const experienceContainer = document.getElementById("experienceContainer");
const previewExperience = document.getElementById("previewExperience");

let skills = [];
let experiences = [];

/* LIVE PREVIEW */

function updatePreview(){

    previewName.textContent = nameInput.value || "Your Name";
    previewEmail.textContent = emailInput.value || "example@email.com";
    previewPhone.textContent = phoneInput.value || "+00 00000 00000";

    previewSummary.textContent =
        summaryInput.value ||
        "Your professional summary will appear here.";

    profileCircle.textContent =
        nameInput.value.charAt(0).toUpperCase() || "E";

    saveData();
}

nameInput.addEventListener("input", updatePreview);
emailInput.addEventListener("input", updatePreview);
phoneInput.addEventListener("input", updatePreview);
summaryInput.addEventListener("input", updatePreview);

/* ADD SKILLS */

addSkillBtn.addEventListener("click", () => {

    const skill = skillInput.value.trim();

    if(skill === ""){
        alert("Please enter a skill");
        return;
    }

    skills.push(skill);

    renderSkills();

    skillInput.value = "";

    saveData();
});

function renderSkills(){

    skillsContainer.innerHTML = "";
    previewSkills.innerHTML = "";

    skills.forEach(skill => {

        const skillChip = document.createElement("span");
        skillChip.classList.add("skill-chip");
        skillChip.textContent = skill;

        skillsContainer.appendChild(skillChip);

        const previewTag = document.createElement("span");
        previewTag.classList.add("preview-tag");
        previewTag.textContent = skill;

        previewSkills.appendChild(previewTag);
    });
}

/* ADD EXPERIENCE */

addExperienceBtn.addEventListener("click", () => {

    const company = companyInput.value.trim();
    const role = roleInput.value.trim();
    const duration = durationInput.value.trim();

    if(company === "" || role === "" || duration === ""){
        alert("Please fill all experience fields");
        return;
    }

    const experience = {
        company,
        role,
        duration
    };

    experiences.push(experience);

    renderExperience();

    companyInput.value = "";
    roleInput.value = "";
    durationInput.value = "";

    saveData();
});

function renderExperience(){

    experienceContainer.innerHTML = "";
    previewExperience.innerHTML = "";

    experiences.forEach(exp => {

        const expBox = document.createElement("div");
        expBox.classList.add("exp-box");

        expBox.innerHTML = `
            <h3>${exp.role}</h3>
            <p>${exp.company}</p>
            <small>${exp.duration}</small>
        `;

        experienceContainer.appendChild(expBox);

        const previewBox = document.createElement("div");
        previewBox.classList.add("preview-exp-box");

        previewBox.innerHTML = `
            <h3>${exp.role}</h3>
            <p>${exp.company}</p>
            <small>${exp.duration}</small>
        `;

        previewExperience.appendChild(previewBox);
    });
}

/* FORM VALIDATION */

const resumeForm = document.getElementById("resumeForm");

resumeForm.addEventListener("submit", (e) => {

    e.preventDefault();

    if(
        nameInput.value.trim() === "" ||
        emailInput.value.trim() === "" ||
        phoneInput.value.trim() === ""
    ){
        alert("Please fill all required fields");
        return;
    }

    alert("Resume Saved Successfully!");

    saveData();
});

/* LOCAL STORAGE */

function saveData(){

    const resumeData = {
        name: nameInput.value,
        email: emailInput.value,
        phone: phoneInput.value,
        summary: summaryInput.value,
        skills: skills,
        experiences: experiences
    };

    localStorage.setItem(
        "resumeData",
        JSON.stringify(resumeData)
    );
}

function loadData(){

    const savedData = JSON.parse(
        localStorage.getItem("resumeData")
    );

    if(savedData){

        nameInput.value = savedData.name || "";
        emailInput.value = savedData.email || "";
        phoneInput.value = savedData.phone || "";
        summaryInput.value = savedData.summary || "";

        skills = savedData.skills || [];
        experiences = savedData.experiences || [];

        updatePreview();
        renderSkills();
        renderExperience();
    }
}

loadData();