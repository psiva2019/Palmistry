# கைரேகை — Tamil Palmistry

A Tamil-first, mobile-friendly palmistry experience. MediaPipe validates a single hand and estimates whether it is the left or right hand in the browser. The browser deskews a 384 × 384 palm crop, enhances local crease contrast, and draws landmark-guided line paths. After explicit consent, the crop and its geometric hints are sent to a Next.js API route, which asks Gemini for a structured, non-fatalistic Tamil cultural reading.

The line paths are **anatomical guide estimates**, not a trained palm-line segmentation model or scientific predictions. The optional Python service provides CLAHE enhancement and multi-scale ridge extraction, with an optional ONNX segmentation-model slot.

## Requirements

- Node.js 20.9 or later and npm
- Python 3.9+ only if you want to run the optional CV service
- A Gemini API key from Google AI Studio for generated readings

## Run the Next.js app

From the project directory:

```bash
npm install
cp .env.example .env.local
```

Open `.env.local` and set your server-side key:

```dotenv
GEMINI_API_KEY=your-google-ai-studio-api-key
GOOGLE_CLIENT_ID=your-google-oauth-web-client-id.apps.googleusercontent.com
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-oauth-web-client-id.apps.googleusercontent.com
APP_ENCRYPTION_SECRET=replace-with-a-long-random-secret
NEXT_PUBLIC_APP_LOCALE=en
```

Then start the development server:

```bash
npm run dev
```

Open <http://localhost:3000>. MediaPipe's web assembly and hand-landmarker model are loaded from their public CDNs, so the first scanner load requires internet access. Direct live-camera access requires a secure context: `localhost` is supported for local development; deployed sites must use HTTPS. On mobile, use **படம் எடு / தேர்வு** to open the device camera, or **படத்தைப் பதிவேற்று** to select an existing image. You can also choose a JPEG, PNG, or WebP image up to 10 MB.

Before a reading request is made, the app asks the user to confirm that the cropped palm image will be sent to Google's Gemini API. The Next.js app does not persist the image. Keep `GEMINI_API_KEY` on the server; do not rename it to a `NEXT_PUBLIC_` variable.

## Optional Python CV service

The service is independent of the app and is not required for normal use. It accepts a palm image at `POST /analyze`, validates hand presence, applies OpenCV CLAHE, and returns a multi-scale ridge mask, detected ridge segments, and previews.

```bash
cd cv-service
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Check the health endpoint and submit an image:

```bash
curl http://127.0.0.1:8000/health
curl -X POST http://127.0.0.1:8000/analyze \
  -F "file=@/path/to/palm.jpg"
```

If you have a compatible OpenCV DNN ONNX segmentation model, set `PALM_ONNX_MODEL=/absolute/path/to/model.onnx` before starting the service. Its output must be a finite, single-channel segmentation mask. Without that setting, the service uses its built-in multi-scale black-hat ridge detector. `CV_ALLOWED_ORIGINS` is a comma-separated CORS allow-list and defaults to `http://localhost:3000`.

## Debug run mode

VS Code includes a one-command debug setup for the two local processes:

1. Install dependencies with `npm install`.
2. Run **Tasks: Run Task → Palmistry: Setup CV Service** once to create `cv-service/.venv` and install the Python dependencies.
3. Create `.env.local` from `.env.example` and set `GEMINI_API_KEY`.
4. Open **Run and Debug**, select **Palmistry: Debug Full App**, and press **F5**.

The full setup starts:

- Next.js at <http://localhost:3000>, with Node debugging attached
- the FastAPI CV service at <http://127.0.0.1:8000>

You can run or debug each process separately with **Palmistry: Debug Next.js** and **Palmistry: Debug CV Service**. Health check the CV service at <http://127.0.0.1:8000/health>.

For reading failures, open the browser developer console and the Next.js terminal output. Browser and API logs share a request ID; the logs include request timing, validation stages, HTTP/network status, and redacted exception details. Palm image contents and API keys are not logged.

## Checks

```bash
npm run typecheck
npm run build
```

## Privacy and responsible use

Computer vision runs in the browser unless the optional Python service is called separately. Reading generation transmits the cropped palm image to Gemini only after the user checks the consent box. The app does not save images or readings. Palmistry is presented as cultural entertainment, not a scientific forecast, medical assessment, or substitute for professional advice.
