# MindMitra

MindMitra is a comprehensive mental health platform designed to provide interactive chat sessions, analyze user input, and generate detailed mental health reports. The application leverages a robust web stack and a local NLP engine to ensure privacy, responsiveness, and localized data processing.

## Key Features

- **Interactive Sessions Dashboard:** A functional dashboard that allows users to view a history of their mental health conversations. It fetches session summaries and associated chat messages from the database and displays them in a clean, interactive UI.
- **Ghost Chat:** A high-tech, anonymous chat interface focused on privacy with zero data persistence.
- **Realistic Voice Integration:** Utilizes Microsoft Edge TTS within a Python backend to provide high-quality, free, and realistic voice responses, optimized for local execution.
- **Facial Analysis:** Integration with face-api.js for client-side processing.
- **Secure Data Management:** Employs MongoDB for persistent data storage (for standard sessions), and uses bcrypt and JWT for secure authentication.

## Architecture and Technology Stack

### Frontend
- **Framework:** Next.js (React)
- **Styling:** Tailwind CSS (with clsx and tailwind-merge)
- **UI Components:** Minimalistic and accessible components, enhanced with Lucide React icons.
- **Machine Learning (Client):** TensorFlow.js and face-api.js for in-browser processing.
- **Exporting Tools:** jsPDF and html2canvas for generating conversation reports.

### Backend and Local Services
- **API & Routing:** Next.js API Routes.
- **Database:** MongoDB (via Mongoose).
- **Local Voice Server:** A Flask-based Python server (`local_hf_server.py`) tailored to run optimized text-to-speech services locally without overwhelming system resources. It serves as a fast TTS engine using Edge TTS.

## Getting Started

### Prerequisites
- Node.js (v20 or higher recommended)
- Python 3.x
- MongoDB

### Installation

1. Navigate to the frontend directory and install dependencies:
   ```bash
   cd client
   npm install
   ```

2. Set up the Python environment and install backend dependencies for the local server:
   ```bash
   pip install flask flask-cors transformers torch edge-tts
   ```

### Running the Application

1. **Start the Next.js Frontend:**
   Navigate into the `client` directory and start the development server.
   ```bash
   cd client
   npm run dev
   ```

2. **Start the Local TTS Server:**
   From the root folder, run the Python server to enable local text-to-speech capabilities.
   ```bash
   python local_hf_server.py
   ```

3. **Access the Application:**
   Open your browser and navigate to `http://localhost:3000` to interact with MindMitra.

## Project Structure

- `client/`: Contains the Next.js frontend application, React components, and client-side utilities.
- `local_hf_server.py`: A Python Flask backend that handles text-to-speech generation.
- `run_llm.py`: Additional script for running local execution pipelines.

## Security and Privacy
MindMitra takes user privacy seriously. The Ghost Chat feature guarantees zero data persistence during anonymous sessions. All authentication is securely managed using industry-standard cryptography and JSON Web Tokens.
