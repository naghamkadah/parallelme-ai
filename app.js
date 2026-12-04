from pathlib import Path
p = Path("/mnt/data/ParallelMe_Multilingual_app.js")
s = p.read_text(encoding="utf-8")
assert 'async function openAiVideoForField(fieldName, data) {' in s
assert 'const videoCtx = videoCanvas.getContext("2d");' in s

# Extend the existing runtime state, keeping all other app features intact.
s = s.replace('  avatarImg: null,\n  sceneImages: {}', '  avatarImg: null,\n  characterChoice: "female",\n  temporaryPhoto: null,\n  sceneImages: {}', 1)

# The browser voice engine already follows language; pick a matching locale, without
# pretending that a specific masculine/feminine voice is guaranteed on each device.
s = s.replace('  utter.lang = state.lang === "ar" ? "ar-SA" : state.lang === "en" ? "en-US" : "he-IL";',
'''  utter.lang = state.lang === "ar" ? "ar-SA" : state.lang === "en" ? "en-US" : "he-IL";
  const allVoices = window.speechSynthesis.getVoices();
  const languagePrefix = utter.lang.slice(0, 2).toLowerCase();
  const matchingVoices = allVoices.filter(v => v.lang.toLowerCase().startsWith(languagePrefix));
  if (matchingVoices.length) utter.voice = matchingVoices[0];''', 1)

# The rendered avatar is either their locally chosen picture or a basic gender icon.
s = s.replace('  if (videoState.avatarImg) {\n    videoCtx.drawImage(videoState.avatarImg, badgeX - badgeR, badgeY - badgeR, badgeR * 2, badgeR * 2);',
'''  if (videoState.avatarImg) {
    videoCtx.drawImage(videoState.avatarImg, badgeX - badgeR, badgeY - badgeR, badgeR * 2, badgeR * 2);''', 1)
s = s.replace('    videoCtx.fillStyle = "#e0e7ff";\n    videoCtx.beginPath();',
'''    videoCtx.fillStyle = "#e0e7ff";
    videoCtx.beginPath();''', 1)

start=s.index('async function openAiVideoForField(fieldName, data) {')
end=s.index('\ndocument.getElementById("close-video-modal").addEventListener',start)
replacement=r'''// Character selection is intentionally limited to the video experience.
// It does not change any of the eight questions, saved interests, or chosen fields.
const videoCharacterStrings = {
  ar: {
    heading:"مين بدك يكون بطل المحاكاة؟",
    note:"التخصص مأخوذ تلقائيًا من المقارنة، والصوت حسب لغة الموقع.",
    female:"👩 بنت", male:"👨 ولد", photo:"📷 استخدم صورتي",
    choose:"اختار صورة من الجهاز", ready:"الصورة جاهزة للمعاينة",
    privacy:"الصورة اختيارية وتُستخدم محليًا في معاينة الفيديو الحالية. لا يتم رفعها إلى خادم من هذا الخيار.",
    start:"▶️ ابدأ المحاكاة", invalid:"اختار صورة بصيغة JPG أو PNG أو WebP (حتى 5 MB).",
    status:"حضّرنا محاكاة توضيحية حسب اختياراتك. هذه صور متحركة بشكل بسيط وليست فيديو AI واقعيًا بعد.",
    withPhoto:"تم إدخال صورتك في إطار داخل المشاهد، وليس تبديل وجه الممثل."
  },
  he: {
    heading:"מי יופיע בהדמיית העתיד?",
    note:"תחום הלימוד מגיע מההשוואה שבחרת, והקריינות בשפת האתר.",
    female:"👩 אישה", male:"👨 גבר", photo:"📷 להשתמש בתמונה שלי",
    choose:"בחר/י תמונה מהמכשיר", ready:"התמונה מוכנה לתצוגה",
    privacy:"התמונה אופציונלית ומשמשת מקומית בתצוגת הווידאו הנוכחית. היא לא נשלחת לשרת דרך אפשרות זו.",
    start:"▶️ התחלת הדמיה", invalid:"יש לבחור JPG, PNG או WebP עד 5MB.",
    status:"ההדמיה מבוססת על הבחירות שלך. כרגע מוצגות תמונות עם תנועה פשוטה, לא וידאו AI מציאותי.",
    withPhoto:"התמונה משולבת בתגית בפריים; אין החלפת פנים בסרטון."
  },
  en: {
    heading:"Who should appear in your future simulation?",
    note:"The field comes from your comparison; narration uses your site language.",
    female:"👩 Woman", male:"👨 Man", photo:"📷 Use my own photo",
    choose:"Select an image from your device", ready:"Photo ready for preview",
    privacy:"Photo is optional and used locally for the current video preview. It is not uploaded to a server by this option.",
    start:"▶️ Start simulation", invalid:"Select JPG, PNG or WebP, up to 5 MB.",
    status:"This illustration uses your previous choices. It still uses gently animated images, not photorealistic AI video.",
    withPhoto:"Your picture is shown in a small frame; no face replacement is performed."
  }
};
let selectedVideoField = null;
let activeVideoRequest = 0;

function mountVideoCharacterSelector() {
  let picker = document.getElementById("parallelme-video-character-picker");
  if (picker) return picker;
  picker = document.createElement("section");
  picker.id = "parallelme-video-character-picker";
  picker.style.cssText = "border:1px solid #d3aa63;border-radius:18px;padding:18px;margin:12px 0;background:#fffaf0;color:#123b32";
  const header = videoModal.querySelector(".modal-header");
  header.insertAdjacentElement("afterend", picker);
  return picker;
}
function showVideoCharacterPicker(fieldName, data) {
  stopVideoPlayback();
  ++activeVideoRequest;
  selectedVideoField = { fieldName, data };
  videoState.temporaryPhoto = null;
  videoState.avatarImg = null;
  videoState.scenes = [];
  videoState.characterChoice = "female";
  const t = videoCharacterStrings[state.lang] || videoCharacterStrings.he;
  const picker = mountVideoCharacterSelector();
  picker.hidden = false;
  const safeField = escapeHtml(localFieldName(fieldName));
  picker.innerHTML = `
    <h3 style="margin:0 0 8px;font-size:1.25rem">${t.heading}</h3>
    <p style="margin:0 0 14px;font-size:.9rem">${t.note} <strong>${safeField}</strong></p>
    <div style="display:flex;flex-wrap:wrap;gap:9px;margin-bottom:14px">
      <label style="cursor:pointer;padding:10px;border:1px solid #d3aa63;border-radius:13px">
        <input type="radio" name="pm-video-character" value="female" checked> ${t.female}
      </label>
      <label style="cursor:pointer;padding:10px;border:1px solid #d3aa63;border-radius:13px">
        <input type="radio" name="pm-video-character" value="male"> ${t.male}
      </label>
      <label style="cursor:pointer;padding:10px;border:1px solid #d3aa63;border-radius:13px">
        <input type="radio" name="pm-video-character" value="photo"> ${t.photo}
      </label>
    </div>
    <div id="pm-video-photo-area" hidden style="margin-bottom:12px">
      <label style="display:block;margin-bottom:8px">${t.choose}</label>
      <input type="file" accept="image/jpeg,image/png,image/webp" id="pm-video-photo-input">
      <img id="pm-video-photo-preview" alt="" hidden style="width:80px;height:80px;object-fit:cover;border-radius:14px;display:block;margin-top:8px">
      <p style="font-size:.8rem;line-height:1.5">${t.privacy}</p>
    </div>
    <button type="button" class="btn primary" id="pm-video-start">${t.start}</button>`;
  picker.querySelectorAll('input[name="pm-video-character"]').forEach(radio => {
    radio.addEventListener("change", () => {
      videoState.characterChoice = radio.value;
      picker.querySelector("#pm-video-photo-area").hidden = radio.value !== "photo";
    });
  });
  const photoInput = picker.querySelector("#pm-video-photo-input");
  photoInput.addEventListener("change", () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) return;
    if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      photoInput.value = "";
      alert(t.invalid);
      return;
    }
    const fr = new FileReader();
    fr.onload = () => {
      videoState.temporaryPhoto = String(fr.result || "");
      const preview = picker.querySelector("#pm-video-photo-preview");
      preview.src = videoState.temporaryPhoto;
      preview.hidden = false;
    };
    fr.readAsDataURL(file);
  });
  picker.querySelector("#pm-video-start").addEventListener("click", () => {
    if (videoState.characterChoice === "photo" && !videoState.temporaryPhoto) {
      photoInput.focus();
      return;
    }
    picker.hidden = true;
    beginVideoSimulation(selectedVideoField.fieldName, selectedVideoField.data);
  });
  const stage = videoModal.querySelector(".video-stage");
  const controls = videoModal.querySelector(".video-controls");
  if (stage) stage.hidden = true;
  if (controls) controls.hidden = true;
  videoCaptionBox.hidden = true;
  videoStatusText.textContent = "";
  document.getElementById("video-modal-title").textContent =
    `🎬 ${state.lang === "ar" ? "مستقبلك المحتمل" : state.lang === "en" ? "Your possible future" : "העתיד האפשרי שלך"} — ${localFieldName(fieldName)}`;
  videoModal.hidden = false;
}
async function beginVideoSimulation(fieldName, data) {
  const ticket = ++activeVideoRequest;
  const t = videoCharacterStrings[state.lang] || videoCharacterStrings.he;
  const stage = videoModal.querySelector(".video-stage");
  const controls = videoModal.querySelector(".video-controls");
  if (stage) stage.hidden = false;
  if (controls) controls.hidden = false;
  videoCaptionBox.hidden = false;
  videoStatusText.textContent = t.status;
  await loadSceneImages();
  if (ticket !== activeVideoRequest || videoModal.hidden) return;
  const photoUrl = videoState.characterChoice === "photo" ? videoState.temporaryPhoto : null;
  if (photoUrl) {
    const img = new Image();
    img.src = photoUrl;
    await new Promise(resolve => { img.onload = resolve; img.onerror = resolve; });
    if (ticket !== activeVideoRequest || videoModal.hidden) return;
    videoState.avatarImg = img.complete && img.naturalWidth > 0 ? img : null;
  } else {
    videoState.avatarImg = null;
  }
  const scenes = await generateVideoScenes(fieldName, data);
  if (ticket !== activeVideoRequest || videoModal.hidden) return;
  videoState.scenes = scenes;
  if (photoUrl) videoStatusText.textContent = t.withPhoto;
  videoState.sceneIndex = 0;
  videoState.playing = true;
  startCurrentScene(performance.now());
  videoState.rafId = requestAnimationFrame(videoTick);
}
// Keep the original invocation used by the comparison and futures cards.
function openAiVideoForField(fieldName, data) {
  showVideoCharacterPicker(fieldName, data);
}
'''
s = s[:start]+replacement+s[end:]
s=s.replace('document.getElementById("close-video-modal").addEventListener("click", () => {\n  stopVideoPlayback();',
'''document.getElementById("close-video-modal").addEventListener("click", () => {
  ++activeVideoRequest;
  stopVideoPlayback();
  videoState.temporaryPhoto = null;
  videoState.avatarImg = null;''',1)
out=Path("/mnt/data/ParallelMe_VIDEO_CHARACTER_FULL_APP_COPY.txt")
out.write_text(s, encoding="utf-8")
Path("/mnt/data/ParallelMe_VIDEO_CHARACTER_FULL_app.js").write_text(s, encoding="utf-8")
print("Generated:",out,"lines:",len(s.splitlines()),"bytes:",out.stat().st_size)
