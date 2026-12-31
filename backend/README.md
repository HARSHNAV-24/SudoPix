## 🚀 Getting Started — Backend Setup

### Prerequisites
- Python 3.12
- TensorFlow 2.22.1
- pip package manager

### Installation

Navigate to the `backend` directory:

```bash
cd backend
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

### Run the Application

Start the FastAPI development server:

```bash
uvicorn main:app --port 8000
```

Once the server is running, open:

**http://localhost:8000**

> **Note:** Open the application through the local server URL rather than opening the HTML file directly.

### 🧪 Testing

Execute the backend test suite using Pytest:

```bash
pytest -s test_app.py
```

### 🧠 Model Retraining

To retrain the CNN digit-recognition model using the default training configuration:

```bash
python train.py
```

Additional training options:

**Experiment with the MNIST dataset:**

```bash
python train.py --mnist
```

**Train using your own custom digit images:**

```bash
python train.py --custom DIR
```

The custom dataset should follow this directory structure:

```text
DIR/
├── 1/
├── 2/
├── 3/
├── 4/
├── 5/
├── 6/
├── 7/
├── 8/
└── 9/
```

Each numbered directory should contain the corresponding digit image crops.

### ⚙️ Environment Configuration

The backend supports the following environment variables:

| Variable | Description |
|---|---|
| `MODEL_PATH` | Path to the trained CNN model |
| `MAX_UPLOAD_MB` | Maximum permitted image upload size in MB |
| `LOW_CONFIDENCE` | Confidence threshold for uncertain digit predictions |

### 📌 Model Limitations

The currently shipped CNN model has been trained using **font-rendered digit images**.

Consequently, its recognition performance may vary when processing real-world photographs, handwritten Sudoku puzzles, or images with complex backgrounds and distortions.

Retraining with representative custom image crops can help improve recognition performance across diverse input conditions.