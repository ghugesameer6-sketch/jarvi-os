# JARVI OS (local-only version)

Phone (iPhone, Android) aur laptop dono par chalta hai. Jawab dene wala AI aur awaaz sunne wala model, dono aapke device par hi chalte hain.

## Folder mein kya hai
- `index.html`: poora app (design, commands, local AI ka code)
- `sw.js`, `manifest.webmanifest`, `icons/`: offline chalne aur home screen par install karne ke liye
- `fonts/`: optional, neeche dekho

## Step 1: Laptop par test (2 minute)
Is folder mein terminal kholo aur chalao:

    python3 -m http.server 8080

Phir Chrome mein kholo: http://localhost:8080

(`localhost` par mic aur offline mode chalte hain. Folder ko seedha double-click karke kholne se kuch nahi chalega, server zaroori hai.)

## Step 2: Phone par chalane ke liye
Mic aur install ke liye page https par hona chahiye. Sabse aasaan: laptop ke browser mein https://app.netlify.com/drop kholo, is poore folder ko wahan drag karo. Aapko ek https link milega. Wo host sirf files dikhata hai, aapka data nahi dekhta.

iPhone Safari mein wo link kholo, **Share > Add to Home Screen** dabao. Ab ye app ki tarah khulega.

## Step 3: Pehli baar setup (Wi-Fi par)
1. **Local brain** bar mein model chuno aur **Load** dabao. Ye ek baar download hoga, phir offline chalega.
   - **Fast** (~0.4 GB): sabse halka, kam smart
   - **Balanced** (~0.9 GB): iPhone 14 Pro Max ke liye pehli pasand
   - **Smarter** (~1.6 GB): zyada smart, lekin iPhone par memory ki wajah se band ho sakta hai
2. Mic dabao, permission do. Pehli baar speech model (~80 MB) download hoga.
3. Ek saath bolo: "systems kholo, theme gold karo, 2 minute ka timer lagao, aur Japan ki capital batao".

## Zaroori baatein (sach mein)
- **WebGPU chahiye** local AI ke liye. iPhone par iOS 26 ya naya (default on). iOS 18 par Settings > Safari > Advanced > Feature Flags > WebGPU on karo. Android par naya Chrome.
- **Chhota model hai**, ChatGPT jaisa smart nahi. Hinglish aur lambe sawalon mein galtiyan hongi. Maths (jaise "18 percent of 2450") alag se device par sahi hisaab se hota hai. Live cheezein (mausam, news, prices) ye nahi jaanta.
- **Actions** (theme, timer, note, scan, section kholna, core control) bina model ke bhi chalte hain.
- **Awaaz ke baad kuch second ruk sakta hai**, kyunki speech model device par chalta hai. Bolne ke baad 2 second chup raho, wo khud bhej dega.
- **Dhyan rakho:** model band ho jaye ya page reload ho to baaki tabs band karo, Low Power Mode band karo, ya Fast model chuno.

## Privacy: kya bahar jaata hai
- Pehli baar kholte waqt libraries `cdn.jsdelivr.net` se aur model files Hugging Face / GitHub se aati hain. Wo sites aapka IP dekh sakti hain. Aapki baatein, awaaz ya notes kahin nahi jaate.
- Uske baad sab browser ke cache se chalta hai, internet band karke bhi.
- Aapke notes sirf is device ke `localStorage` mein rehte hain.
- Air-gap switch ON karne par naye downloads band ho jaate hain.
- Poori tarah self-hosted chahiye (jsdelivr bhi nahi): `@mlc-ai/web-llm@0.2.79` aur `@huggingface/transformers@3.5.1` ki files aur model files apne folder mein rakh ke `index.html` ke `LLM_LIB` aur `ASR_LIB` links badal do.

## Optional: fonts
Ye app system fonts par chalta hai. Original look ke liye Chakra Petch aur IBM Plex Mono download karke `fonts/ChakraPetch-Medium.woff2` aur `fonts/IBMPlexMono-Regular.woff2` naam se is folder mein rakh do. Na rakho to bhi sab theek chalta hai.

## Bug ya badlav
Kuch kaam na kare to browser ka console error ya screenshot bhej do.
