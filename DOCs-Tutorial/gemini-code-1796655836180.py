import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

doc = docx.Document()

# Page setup - 0.85 inch margins
for section in doc.sections:
    section.top_margin = Inches(0.85)
    section.bottom_margin = Inches(0.85)
    section.left_margin = Inches(0.85)
    section.right_margin = Inches(0.85)

# Base Normal style
normal_style = doc.styles['Normal']
normal_style.font.name = 'Calibri'
normal_style.font.size = Pt(10.5)
normal_style.font.color.rgb = RGBColor(0x1E, 0x29, 0x3B)
normal_style.paragraph_format.space_after = Pt(6)
normal_style.paragraph_format.line_spacing = 1.15

# Helper functions for styling
def set_cell_shading(cell, color_hex):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shading)

def set_cell_margins(cell, top=80, bottom=80, left=120, right=120):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

def add_heading_1(text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.font.name = 'Calibri'
    run.font.size = Pt(15)
    run.font.bold = True
    run.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A)
    pPr = p._p.get_or_add_pPr()
    pBdr = parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="8" w:space="3" w:color="0284C7"/></w:pBdr>')
    pPr.append(pBdr)
    return p

def add_heading_2(text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.font.name = 'Calibri'
    run.font.size = Pt(12)
    run.font.bold = True
    run.font.color.rgb = RGBColor(0x03, 0x69, 0xA1)
    return p

def add_bullet(lead_bold, text):
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.space_before = Pt(1)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.12
    if lead_bold:
        r_bold = p.add_run(lead_bold)
        r_bold.font.name = 'Calibri'
        r_bold.font.size = Pt(10.5)
        r_bold.font.bold = True
        r_bold.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A)
    r_txt = p.add_run(text)
    r_txt.font.name = 'Calibri'
    r_txt.font.size = Pt(10.5)
    r_txt.font.color.rgb = RGBColor(0x1E, 0x29, 0x3B)
    return p

def add_code_block(code_text, label=None):
    if label:
        p_lbl = doc.add_paragraph()
        p_lbl.paragraph_format.space_before = Pt(6)
        p_lbl.paragraph_format.space_after = Pt(2)
        p_lbl.paragraph_format.keep_with_next = True
        r_lbl = p_lbl.add_run(label)
        r_lbl.font.name = 'Calibri'
        r_lbl.font.size = Pt(9.5)
        r_lbl.font.bold = True
        r_lbl.font.color.rgb = RGBColor(0x33, 0x41, 0x55)

    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(6.8)
    cell = tbl.cell(0, 0)
    cell.width = Inches(6.8)
    set_cell_shading(cell, "0F172A")
    set_cell_margins(cell, top=100, bottom=100, left=140, right=140)

    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = parse_xml(f'''
        <w:tcBorders {nsdecls("w")}>
            <w:top w:val="single" w:sz="4" w:space="0" w:color="334155"/>
            <w:left w:val="single" w:sz="18" w:space="0" w:color="38BDF8"/>
            <w:bottom w:val="single" w:sz="4" w:space="0" w:color="334155"/>
            <w:right w:val="single" w:sz="4" w:space="0" w:color="334155"/>
        </w:tcBorders>
    ''')
    tcPr.append(tcBorders)

    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.05
    run = p.add_run(code_text.strip())
    run.font.name = 'Consolas'
    run.font.size = Pt(8.8)
    run.font.color.rgb = RGBColor(0xE2, 0xE8, 0xF0)

    p_spacer = doc.add_paragraph()
    p_spacer.paragraph_format.space_before = Pt(0)
    p_spacer.paragraph_format.space_after = Pt(4)

def add_callout(title_text, body_text):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(6.8)
    cell = tbl.cell(0, 0)
    cell.width = Inches(6.8)
    set_cell_shading(cell, "F0F9FF")
    set_cell_margins(cell, top=80, bottom=80, left=140, right=120)
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = parse_xml(f'''
        <w:tcBorders {nsdecls("w")}>
            <w:top w:val="none"/>
            <w:left w:val="single" w:sz="18" w:space="0" w:color="0284C7"/>
            <w:bottom w:val="none"/>
            <w:right w:val="none"/>
        </w:tcBorders>
    ''')
    tcPr.append(tcBorders)
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.12
    r1 = p.add_run(title_text + ": ")
    r1.font.name = 'Calibri'
    r1.font.size = Pt(10)
    r1.font.bold = True
    r1.font.color.rgb = RGBColor(0x03, 0x69, 0xA1)
    r2 = p.add_run(body_text)
    r2.font.name = 'Calibri'
    r2.font.size = Pt(10)
    r2.font.color.rgb = RGBColor(0x1E, 0x29, 0x3B)

    p_sp = doc.add_paragraph()
    p_sp.paragraph_format.space_before = Pt(0)
    p_sp.paragraph_format.space_after = Pt(4)

# Header & Footer
header = doc.sections[0].header
hp = header.paragraphs[0]
hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
hrun = hp.add_run("Three.js Learning Notes — Chapter 2 (Updated with 7-Zone Architecture & SpotLight)")
hrun.font.name = 'Calibri'
hrun.font.size = Pt(8.5)
hrun.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)

footer = doc.sections[0].footer
fp = footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
frun = fp.add_run("Chapter 2 Reference — Lights, SpotLight, PBR Materials, OrbitControls, TransformControls & 7-Zone Structure")
frun.font.name = 'Calibri'
frun.font.size = Pt(8.5)
frun.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)

# Title Banner
title_p = doc.add_paragraph()
title_p.paragraph_format.space_before = Pt(0)
title_p.paragraph_format.space_after = Pt(2)
trun = title_p.add_run("Three.js Learning Notes — Chapter 2 (Complete)")
trun.font.name = 'Calibri'
trun.font.size = Pt(22)
trun.font.bold = True
trun.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A)

sub_p = doc.add_paragraph()
sub_p.paragraph_format.space_before = Pt(0)
sub_p.paragraph_format.space_after = Pt(10)
srun = sub_p.add_run("How to structure Three.js code cleanly (The 7-Zone Blueprint), plus Lights (Ambient, Directional, Point, SpotLight), PBR Materials, Shadows, OrbitControls & TransformControls in three-lighting-lab.")
srun.font.name = 'Calibri'
srun.font.size = Pt(11)
srun.font.italic = True
srun.font.color.rgb = RGBColor(0x47, 0x55, 0x69)

# Summary Table of Chapter 2 Lessons
tbl_sum = doc.add_table(rows=7, cols=2)
tbl_sum.alignment = WD_TABLE_ALIGNMENT.CENTER
tbl_sum.autofit = False
col_w = [Inches(2.1), Inches(4.7)]
headers_sum = ["Lesson / Concept", "Core Takeaway"]
for j, htext in enumerate(headers_sum):
    c = tbl_sum.cell(0, j)
    c.width = col_w[j]
    set_cell_shading(c, "0F172A")
    set_cell_margins(c, top=70, bottom=70, left=100, right=100)
    p = c.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(htext)
    r.font.name = 'Calibri'
    r.font.size = Pt(10)
    r.font.bold = True
    r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

rows_data = [
    ("1. 7-Zone Code Architecture", "Why execution order matters in Three.js and how to divide main.js into 7 numbered zones so adding features never breaks references."),
    ("2. Project Setup", "Dedicated sandbox (three-lighting-lab) with Vite + Three.js, a single sphere over a floor plane, and an HTML control panel."),
    ("3. Four Three.js Light Types", "AmbientLight (uniform fill), DirectionalLight (parallel sun-like rays), PointLight (local orbiting bulb), and SpotLight (focused cone with angle & penumbra)."),
    ("4. MeshStandardMaterial & Shadows", "Interactive sliders for roughness (0.05–1.0) and metalness (0–1), plus PCFSoftShadowMap with castShadow and receiveShadow."),
    ("5. OrbitControls", "Imported from three/addons/controls/OrbitControls.js with enableDamping = true, orbitControls.update() in animate(), and floor angle clamping."),
    ("6. TransformControls & Reset", "Move/Rotate/Scale gizmo attached via transformControls.getHelper(), dragging-changed pause on OrbitControls, hotkeys (W/E/R/H/C), and Camera/Sphere resets.")
]
for i, (topic, takeaway) in enumerate(rows_data, start=1):
    bg = "F8FAFC" if i % 2 == 1 else "FFFFFF"
    for j, val in enumerate([topic, takeaway]):
        c = tbl_sum.cell(i, j)
        c.width = col_w[j]
        set_cell_shading(c, bg)
        set_cell_margins(c, top=60, bottom=60, left=100, right=100)
        p = c.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.1
        r = p.add_run(val)
        r.font.name = 'Calibri'
        r.font.size = Pt(9.5)
        r.font.bold = (j == 0)
        r.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A) if j == 0 else RGBColor(0x1E, 0x29, 0x3B)

# Section 1: Code Architecture & Why Order Matters
add_heading_1("1. How to Keep Three.js Code Clean & Why Order Matters")
add_bullet("Why execution order matters in Three.js: ", "JavaScript executes top-to-bottom. A scene must exist before you call scene.add(...), camera and renderer.domElement must exist before creating OrbitControls or TransformControls, and objects/lights must be declared before UI event listeners or the animate() loop reference them. Pasting code out of order triggers ReferenceError ('Cannot access X before initialization') or attaches controls to undefined objects.")
add_bullet("Habit 1 — Divide main.js into 7 Numbered Zones: ", "Use clear banner comments so every new feature has one exact home from top to bottom:")
add_bullet("  Zone 1 — Constants & Defaults: ", "Canvas selector and default vectors (defaultCameraPos, defaultTarget).")
add_bullet("  Zone 2 — Scene, Camera, Renderer & OrbitControls: ", "Core WebGL setup, shadow map settings, and camera navigation.")
add_bullet("  Zone 3 — Meshes & TransformControls: ", "Floor plane, hero sphere, and gizmo helper attachment.")
add_bullet("  Zone 4 — Lights & Light Helpers: ", "AmbientLight, DirectionalLight, PointLight, SpotLight (plus spotLight.target), and visual helpers.")
add_bullet("  Zone 5 — UI & Keyboard Listeners: ", "Grouped DOM references (const ui = { ... }), slider 'input' listeners, shadow toggles, reset functions, and keydown shortcuts.")
add_bullet("  Zone 6 — Animation Loop (animate): ", "Frame-by-frame updates (orbiting PointLight, orbitControls.update(), renderer.render(scene, camera)).")
add_bullet("  Zone 7 — Resize Handler: ", "Always stays at the very bottom to update camera.aspect and renderer.setSize.")
add_bullet("Habit 2 — Group Related Variables in Objects: ", "Store UI elements inside a single const ui = { ... } object instead of dozens of loose const declarations.")
add_bullet("Habit 3 — Split into Modules When Growing: ", "Once a project exceeds ~150–200 lines, split into src/lights.js (lights + helpers), src/ui.js (DOM bindings), and src/main.js (scene, camera, controls, and loop).")

# Section 2: Project Setup
add_heading_1("2. Scaffolding three-lighting-lab")
add_bullet("Folder structure: ", "Created C:\\shared\\xampp\\htdocs\\courses\\three_javascript\\three-lighting-lab with index.html, package.json (\"type\": \"module\"), src/style.css, and src/main.js.")
add_bullet("Single-object focus: ", "Using one hero SphereGeometry above a PlaneGeometry floor keeps lighting angles, specular highlights, and shadow projection easy to read without shader complexity.")

add_code_block("""cd C:\\shared\\xampp\\htdocs\\courses\\three_javascript
mkdir three-lighting-lab
cd three-lighting-lab
npm init -y
npm install --save-dev vite
npm install three
npm run dev""", "PowerShell Setup Commands")

add_code_block("""{
  "name": "three-lighting-lab",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "devDependencies": {
    "vite": "^6.0.0"
  },
  "dependencies": {
    "three": "^0.170.0"
  }
}""", "package.json")

# Section 3: Lighting, Materials & Shadows
add_heading_1("3. Four Lighting Types, PBR Materials & Shadows")
add_bullet("AmbientLight: ", "Adds uniform base illumination from all directions so unlit sides are not pure black; cannot cast shadows.")
add_bullet("DirectionalLight: ", "Emits parallel rays from a position toward the origin (similar to sunlight) and casts sharp directional shadows when castShadow = true.")
add_bullet("PointLight: ", "Emits light outward in all directions from a single point with distance/decay falloff; animated in an orbit around the sphere to show moving highlights and shadows.")
add_bullet("SpotLight (New in Step 1): ", "Shines a focused cone of light from spotLight.position toward spotLight.target. Always add both scene.add(spotLight) and scene.add(spotLight.target). Key properties: angle (cone width in radians via THREE.MathUtils.degToRad) and penumbra (0 = sharp edge, 1 = soft feathered edge).")
add_bullet("Roughness vs. Metalness: ", "Roughness (0.05 to 1.0) controls whether specular reflections are tight and glossy or wide and matte. Metalness (0 to 1) shifts reflections from dielectric white highlights to tinted metallic reflections.")
add_bullet("Real-time Shadows: ", "Requires renderer.shadowMap.enabled = true (with THREE.PCFSoftShadowMap), light.castShadow = true, sphere.castShadow = true, and floor.receiveShadow = true.")

add_heading_2("Quick Lighting Experiments")
add_bullet("1. Zero Ambient + high Directional/Point: ", "Observe how unlit sides drop into deep shadow when ambient fill is 0.")
add_bullet("2. Roughness 0.05 vs. 1.0: ", "Watch specular highlights tighten into a crisp reflection or spread into a soft matte sheen.")
add_bullet("3. Metalness toward 1.0: ", "See metallic surfaces tint reflections with the sphere's base color rather than white highlights.")
add_bullet("4. SpotLight Angle & Penumbra: ", "Narrow Spot Angle to 10°–15° for a dramatic beam, then slide Penumbra from 0 to 1 to soften the spotlight rim.")

# Section 4: OrbitControls, TransformControls & Camera Reset
add_heading_1("4. OrbitControls, TransformControls & Camera Reset")
add_bullet("OrbitControls addon import: ", "Import from 'three/addons/controls/OrbitControls.js'. When enableDamping = true is set, call orbitControls.update() on every frame inside Zone 6 (animate).")
add_bullet("maxPolarAngle clamp: ", "Setting orbitControls.maxPolarAngle = Math.PI * 0.48 prevents the camera from dipping underneath the floor plane.")
add_bullet("TransformControls gizmo helper: ", "Import from 'three/addons/controls/TransformControls.js', attach to the sphere with transformControls.attach(sphere), and add transformControls.getHelper() to the scene (required in modern Three.js releases r169+).")
add_bullet("Preventing camera spin while dragging: ", "Listen to 'dragging-changed' on transformControls and set orbitControls.enabled = !event.value so dragging an axis handle never orbits the camera.")
add_bullet("Keyboard shortcuts & resets: ", "W = Move (translate), E = Rotate, R = Scale, H = Hide gizmo, C = Reset Camera to (0, 2.2, 5.5) looking at (0, 1.1, 0).")

# Section 5: Complete Source Files (7-Zone Structure + SpotLight)
add_heading_1("5. Complete Zoned Project Files (index.html, src/style.css, src/main.js)")

add_code_block("""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Three.js Lighting Lab</title>
    <link rel="stylesheet" href="/src/style.css" />
  </head>
  <body>
    <canvas id="scene"></canvas>

    <aside class="panel" aria-label="Lighting and Object Controls">
      <h1>Lighting Lab</h1>

      <!-- Lights -->
      <label>
        <span>Ambient Light</span>
        <input id="ambient-intensity" type="range" min="0" max="2" step="0.05" value="0.25" />
      </label>

      <label>
        <span>Directional Light</span>
        <input id="dir-intensity" type="range" min="0" max="4" step="0.05" value="1.8" />
      </label>

      <label>
        <span>Point Light</span>
        <input id="point-intensity" type="range" min="0" max="6" step="0.1" value="1.5" />
      </label>

      <label>
        <span>Spot Light</span>
        <input id="spot-intensity" type="range" min="0" max="12" step="0.2" value="4" />
      </label>

      <label>
        <span>Spot Angle (deg)</span>
        <input id="spot-angle" type="range" min="10" max="65" step="1" value="32" />
      </label>

      <label>
        <span>Spot Penumbra</span>
        <input id="spot-penumbra" type="range" min="0" max="1" step="0.02" value="0.45" />
      </label>

      <hr class="divider" />

      <!-- Material & Shadows -->
      <label>
        <span>Roughness</span>
        <input id="roughness" type="range" min="0.05" max="1" step="0.05" value="0.35" />
      </label>

      <label>
        <span>Metalness</span>
        <input id="metalness" type="range" min="0" max="1" step="0.05" value="0.2" />
      </label>

      <label class="toggle">
        <input id="shadows-enabled" type="checkbox" checked />
        <span>Cast &amp; Receive Shadows</span>
      </label>

      <hr class="divider" />

      <!-- Transform & Camera Controls -->
      <div class="control-group">
        <span class="group-label">Transform Gizmo (W / E / R / H)</span>
        <div class="btn-row">
          <button type="button" data-mode="translate" class="active">Move</button>
          <button type="button" data-mode="rotate">Rotate</button>
          <button type="button" data-mode="scale">Scale</button>
          <button type="button" data-mode="off">Off</button>
        </div>
      </div>

      <div class="btn-row">
        <button type="button" id="reset-camera">Reset Camera</button>
        <button type="button" id="reset-object">Reset Sphere</button>
      </div>
    </aside>

    <script type="module" src="/src/main.js"></script>
  </body>
</html>""", "index.html — Complete File (with SpotLight Controls)")

add_code_block("""* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body,
#scene {
  width: 100%;
  height: 100%;
  display: block;
  overflow: hidden;
  background: #0b101b;
  font-family: system-ui, -apple-system, sans-serif;
  color: #e2e8f0;
}

.panel {
  position: fixed;
  top: 1rem;
  right: 1rem;
  width: 240px;
  max-height: calc(100vh - 2rem);
  overflow-y: auto;
  padding: 1rem;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.25);
  backdrop-filter: blur(8px);
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.panel h1 {
  font-size: 1rem;
  font-weight: 600;
}

.panel label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.85rem;
}

.panel label.toggle {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.panel input[type="range"] {
  width: 100%;
  accent-color: #38bdf8;
}

.divider {
  border: 0;
  border-top: 1px solid rgba(148, 163, 184, 0.2);
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.group-label {
  font-size: 0.8rem;
  color: #94a3b8;
}

.btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.btn-row button {
  flex: 1 1 auto;
  padding: 0.38rem 0.55rem;
  border-radius: 7px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  background: rgba(30, 41, 59, 0.85);
  color: #e2e8f0;
  font-size: 0.78rem;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.btn-row button:hover {
  border-color: #38bdf8;
}

.btn-row button.active {
  background: rgba(56, 189, 248, 0.22);
  border-color: #38bdf8;
  color: #7dd3fc;
  font-weight: 600;
}""", "src/style.css — Complete File")

add_code_block("""import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

// ============================================================================
// 1. CONSTANTS & DEFAULTS
// ============================================================================
const canvas = document.querySelector('#scene');
const defaultCameraPos = new THREE.Vector3(0, 2.2, 5.5);
const defaultTarget = new THREE.Vector3(0, 1.1, 0);

// ============================================================================
// 2. SCENE, CAMERA, RENDERER & ORBIT CONTROLS
// ============================================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b101b);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.copy(defaultCameraPos);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.target.copy(defaultTarget);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.06;
orbitControls.minDistance = 2.2;
orbitControls.maxDistance = 14;
orbitControls.maxPolarAngle = Math.PI * 0.48;
orbitControls.update();

// ============================================================================
// 3. MESHES & TRANSFORM CONTROLS
// ============================================================================
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.05 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const sphereMaterial = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  roughness: 0.35,
  metalness: 0.2
});
const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 48), sphereMaterial);
sphere.position.copy(defaultTarget);
sphere.castShadow = true;
sphere.receiveShadow = true;
scene.add(sphere);

const transformControls = new TransformControls(camera, renderer.domElement);
transformControls.attach(sphere);
const gizmoHelper = transformControls.getHelper();
scene.add(gizmoHelper);

transformControls.addEventListener('dragging-changed', (event) => {
  orbitControls.enabled = !event.value;
});

// ============================================================================
// 4. LIGHTS (AND FUTURE LIGHT HELPERS)
// ============================================================================
const ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xf8fafc, 1.8);
dirLight.position.set(3.5, 5, 2.5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
scene.add(dirLight);

const pointLight = new THREE.PointLight(0xf59e0b, 1.5, 12, 1.5);
pointLight.position.set(-2.2, 2.2, 1.8);
pointLight.castShadow = true;
scene.add(pointLight);

const spotLight = new THREE.SpotLight(0x38bdf8, 4, 18, THREE.MathUtils.degToRad(32), 0.45, 1.5);
spotLight.position.set(2.5, 4.2, 3.2);
spotLight.target.position.copy(defaultTarget);
spotLight.castShadow = true;
spotLight.shadow.mapSize.set(1024, 1024);
scene.add(spotLight);
scene.add(spotLight.target);

// ============================================================================
// 5. UI & KEYBOARD LISTENERS
// ============================================================================
const ui = {
  ambient: document.querySelector('#ambient-intensity'),
  dir: document.querySelector('#dir-intensity'),
  point: document.querySelector('#point-intensity'),
  spot: document.querySelector('#spot-intensity'),
  spotAngle: document.querySelector('#spot-angle'),
  spotPenumbra: document.querySelector('#spot-penumbra'),
  roughness: document.querySelector('#roughness'),
  metalness: document.querySelector('#metalness'),
  shadows: document.querySelector('#shadows-enabled'),
  modeButtons: document.querySelectorAll('[data-mode]'),
  resetCamera: document.querySelector('#reset-camera'),
  resetObject: document.querySelector('#reset-object')
};

ui.ambient.addEventListener('input', () => (ambientLight.intensity = Number(ui.ambient.value)));
ui.dir.addEventListener('input', () => (dirLight.intensity = Number(ui.dir.value)));
ui.point.addEventListener('input', () => (pointLight.intensity = Number(ui.point.value)));
ui.spot.addEventListener('input', () => (spotLight.intensity = Number(ui.spot.value)));
ui.spotAngle.addEventListener('input', () => {
  spotLight.angle = THREE.MathUtils.degToRad(Number(ui.spotAngle.value));
});
ui.spotPenumbra.addEventListener('input', () => {
  spotLight.penumbra = Number(ui.spotPenumbra.value);
});

ui.roughness.addEventListener('input', () => (sphereMaterial.roughness = Number(ui.roughness.value)));
ui.metalness.addEventListener('input', () => (sphereMaterial.metalness = Number(ui.metalness.value)));

ui.shadows.addEventListener('change', () => {
  const enabled = ui.shadows.checked;
  renderer.shadowMap.enabled = enabled;
  dirLight.castShadow = enabled;
  pointLight.castShadow = enabled;
  spotLight.castShadow = enabled;
  floor.receiveShadow = enabled;
  sphere.castShadow = enabled;
  sphereMaterial.needsUpdate = true;
});

function setTransformMode(mode) {
  ui.modeButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mode));
  if (mode === 'off') {
    transformControls.enabled = false;
    gizmoHelper.visible = false;
  } else {
    transformControls.enabled = true;
    gizmoHelper.visible = true;
    transformControls.setMode(mode);
  }
}

ui.modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => setTransformMode(btn.dataset.mode));
});

function resetCamera() {
  camera.position.copy(defaultCameraPos);
  orbitControls.target.copy(defaultTarget);
  orbitControls.update();
}

ui.resetCamera.addEventListener('click', resetCamera);
ui.resetObject.addEventListener('click', () => {
  sphere.position.copy(defaultTarget);
  sphere.rotation.set(0, 0, 0);
  sphere.scale.set(1, 1, 1);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'w') setTransformMode('translate');
  if (key === 'e') setTransformMode('rotate');
  if (key === 'r') setTransformMode('scale');
  if (key === 'h') setTransformMode('off');
  if (key === 'c') resetCamera();
});

// ============================================================================
// 6. ANIMATION LOOP
// ============================================================================
const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();
  pointLight.position.x = Math.cos(t * 0.9) * 2.6;
  pointLight.position.z = Math.sin(t * 0.9) * 2.6;

  orbitControls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

// ============================================================================
// 7. RESIZE HANDLER
// ============================================================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});""", "src/main.js — Complete 7-Zone File")

add_callout("Up Next in three-lighting-lab", "Step 2 adds Light Helpers (DirectionalLightHelper, PointLightHelper, SpotLightHelper) inside Zone 4 and Zone 6, and Step 3 adds Raycaster click-selection so you can click the sphere or any light helper to attach TransformControls.")

output_path = "three-chapter2-zoned.docx"
doc.save(output_path)
print("Saved:", output_path)