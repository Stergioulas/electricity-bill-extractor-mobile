# BillFlow Mobile

A mobile application for extracting key information from Greek electricity bills using Google Gemini AI.

The project contains an **Expo / React Native** mobile app and a **Python / FastAPI** backend. A user can select a PDF or image of an electricity bill, take a photo, review and edit the extracted fields, then confirm and share the result as JSON.

> **Project status:** Working prototype. The app has been tested locally with an iPhone using Expo Go and a FastAPI backend running on the same local network. It is not a production deployment.

## Features

- Select an electricity bill as a PDF from the device.
- Select an existing photo or take a new photo.
- Send the file to the FastAPI backend.
- Extract bill information with Google Gemini.
- Review and edit the extracted values before confirmation.
- Confirm the data and share the resulting JSON.
- Display extraction metadata such as model, response time and token usage.

### Extracted fields

| Field | Description |
|---|---|
| `full_name` | Customer / account holder name |
| `street_address` | Supply address (street and number) |
| `postal_code` | Postal code of the supply address |
| `city_or_area` | City or area of the supply address |
| `supply_number` | Electricity supply number |
| `provider` | Electricity provider |
| `field_notes` | Notes about unclear or uncertain fields |

The application is designed to identify the **supply address**, not a separate mailing address, when the two differ. Users should always review the extracted information before confirming it.

## Technology stack

### Mobile
- React Native
- Expo
- TypeScript
- Expo Document Picker
- Expo Image Picker
- Expo File System / Expo Fetch

### Backend
- Python
- FastAPI
- Uvicorn
- Google Gen AI SDK
- Pydantic
- python-dotenv

### AI
- Google Gemini API
- Default model: `gemini-3.5-flash-lite`

## Project structure

```text
electricity-bill-extractor-mobile/
├── backend/
│   ├── .env                  # Create locally; never commit
│   ├── .gitignore
│   ├── extractor.py          # Gemini extraction logic
│   ├── main.py               # FastAPI application and endpoints
│   └── models.py             # Pydantic response model
│
├── mobile/
│   ├── App.tsx               # Main mobile application
│   ├── app.json
│   ├── package.json
│   ├── package-lock.json
│   ├── index.ts
│   └── assets/
│
└── README.md
```

## Requirements

- Python 3.10 or newer
- Node.js (LTS recommended) and npm
- A Google Gemini API key
- Expo Go on a physical iOS or Android device for local testing
- Mobile device and development computer connected to the same Wi-Fi network when using the local backend

## Setup and run locally

Follow these steps from the repository root.

### 1. Clone the repository

```bash
git clone https://github.com/Stergioulas/electricity-bill-extractor-mobile.git
cd electricity-bill-extractor-mobile
```

### 2. Configure the backend

Open a terminal in the `backend` directory:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment.

**Windows PowerShell:**
```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux:**
```bash
source .venv/bin/activate
```

Install the backend dependencies:

```bash
pip install fastapi "uvicorn[standard]" python-multipart google-genai pydantic python-dotenv
```

Create a file named `.env` inside the `backend` folder:

```env
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Replace the placeholder with your own Gemini API key. Keep this key in the backend only. **Never put the API key in the mobile app or commit the `.env` file to GitHub.**

Start the API:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Keep this terminal open while using the mobile app.

### 3. Check that the backend is running

On the development computer, open:

- Health check: `http://127.0.0.1:8000/health`
- Interactive API documentation: `http://127.0.0.1:8000/docs`

The health check should return a JSON response similar to:

```json
{
  "status": "healthy",
  "service": "electricity-bill-extractor-api"
}
```

### 4. Configure the mobile app to reach the backend

Find the `API_BASE_URL` constant near the top of `mobile/App.tsx`.

Set it to the development computer's local network IP address, for example:

```ts
const API_BASE_URL = "http://192.168.1.37:8000";
```

Replace `192.168.1.37` with the computer's current LAN IP address. On Windows, run `ipconfig` and look for the IPv4 address of the active network adapter.

The phone and computer must be on the same Wi-Fi network. The backend must be started with `--host 0.0.0.0` so that the phone can reach it. If the connection fails, check the IP address and Windows Firewall rules for port `8000`.

> The example IP address is specific to one local network and will usually need to be changed on another computer or network.

### 5. Install and start the mobile app

Open a **second terminal** in the `mobile` directory:

```bash
cd mobile
npm install
npx expo start
```

For a clean Metro cache, use:

```bash
npx expo start -c
```

Open Expo Go on the iPhone or Android device and scan the QR code displayed by Expo. Keep both the backend and Expo terminals running during local testing.

## How to use the app

1. Open BillFlow in Expo Go.
2. Tap **Νέος λογαριασμός** (New bill).
3. Choose one of the available options:
   - **Επιλογή PDF** — select a PDF from the device.
   - **Επιλογή φωτογραφίας** — choose an existing image.
   - **Χρήση κάμερας** — take a new photo of the bill.
4. Tap **Αναγνώριση λογαριασμού** (Extract bill).
5. Wait for the backend to send the document to Gemini and return the extracted data.
6. Review every field and edit any incorrect or incomplete values.
7. Tap **Επιβεβαίωση & εξαγωγή JSON** (Confirm & export JSON).
8. Use the iOS / Android share sheet to copy, save or share the confirmed JSON.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | Basic API status message |
| `GET` | `/health` | Health check |
| `POST` | `/api/v1/extract` | Extract fields from an uploaded bill |

The extraction endpoint expects a multipart form upload with the file field named `file`.

Supported file types:
- PDF
- JPEG
- PNG

Maximum upload size: **15 MB**.

The extraction response includes the extracted `data`, response time, token usage, model name and cost metadata.

## Troubleshooting

### The phone cannot connect to the backend
- Confirm that the backend terminal is still running.
- Confirm that the phone and computer are on the same Wi-Fi network.
- Open `http://YOUR_COMPUTER_IP:8000/health` in the phone's browser.
- Check the `API_BASE_URL` value in `mobile/App.tsx`.
- Check whether Windows Firewall is blocking inbound connections to port `8000`.

### The backend reports that the API key is missing
- Confirm that `backend/.env` exists.
- Check that `GEMINI_API_KEY` is set correctly.
- Restart Uvicorn after changing the `.env` file.
- Never share or commit the API key.

### The upload is rejected
- Use a PDF, JPG/JPEG or PNG file.
- Make sure the file is not empty and does not exceed 15 MB.
- Check the backend terminal for the detailed error.

### Gemini is temporarily unavailable
The backend retries certain temporary Gemini capacity and rate-limit errors. If the request still fails, wait briefly and try again.

## Security and limitations

- The Gemini API key is stored on the backend, not in the mobile application.
- The current setup is intended for local development and demonstration.
- The backend currently allows broad CORS origins for development; restrict these before a production deployment.
- The app uses a local network IP address to reach the development backend. A public deployment requires a secure hosted API URL and HTTPS.
- The prototype does not include user authentication, cloud storage, multi-user history or production monitoring.
- Extracted data may contain personal information. Only use bills you are authorized to process, review the results carefully, and avoid using real customer bills for public demonstrations.
- The user must verify all extracted fields before relying on them.

## License

See the [LICENSE](mobile/LICENSE) file in the mobile application directory.
