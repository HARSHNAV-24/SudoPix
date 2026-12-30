# 🧩 Sudopix — AI-Powered Sudoku Solver

**Transforming Sudoku puzzles from pixels into solutions through the power of Artificial Intelligence, Computer Vision, and Algorithmic Optimization.**

Sudopix is an intelligent Sudoku-solving application that bridges the gap between visual perception and computational reasoning. By integrating **OpenCV-based image processing, Deep Learning, and advanced combinatorial algorithms**, the system can interpret Sudoku puzzles from uploaded images, recognize numerical digits, reconstruct the puzzle grid, and compute its solution.

Rather than relying on conventional brute-force solving, Sudopix leverages **Donald Knuth's Algorithm X, implemented using the Dancing Links (DLX) technique**, to efficiently solve Sudoku as an Exact Cover Problem.

## ⚙️ Core Technologies & Algorithms

### 1. Computer Vision — OpenCV
Responsible for transforming raw puzzle images into structured digital grids.

- Image preprocessing using grayscale conversion, noise reduction, and thresholding.
- Contour detection to identify the Sudoku grid.
- Perspective transformation to correct tilted or distorted images.
- Grid segmentation to extract individual cells.
- Image normalization to prepare digit images for recognition.

### 2. Deep Learning — Convolutional Neural Networks (CNN)
An image-classification model designed to recognize handwritten or printed Sudoku digits.

- CNN-based feature extraction from individual cell images.
- Digit classification across numerical classes.
- Probability-based predictions and confidence estimation.
- Blank-cell identification and handling.
- Conversion of visual predictions into a structured Sudoku matrix.

### 3. Algorithmic Problem Solving — Dancing Links (DLX)
The core Sudoku-solving engine uses **Knuth's Algorithm X**, an efficient recursive search algorithm for solving Exact Cover Problems.

Sudoku is represented as an Exact Cover Problem consisting of:

- Cell constraints — Every cell must contain exactly one digit.
- Row constraints — Every digit must appear exactly once in each row.
- Column constraints — Every digit must appear exactly once in each column.
- Subgrid constraints — Every digit must appear exactly once in each 3×3 subgrid.

The implementation uses **Dancing Links**, a circular doubly linked-list data structure that enables efficient removal and restoration of candidate constraints during recursive search.

Key techniques include:
- Exact Cover Matrix Construction.
- Algorithm X recursive search.
- Minimum Remaining Values (MRV) / smallest-column selection heuristic.
- Efficient constraint propagation through reversible node operations.
- Backtracking and search-space pruning.
- Solution validation and detection of invalid or multiple-solution puzzles.

### 4. Backend & Integration
The backend connects the computer vision, machine learning, and solving components into a unified processing pipeline.

- Python-based processing engine.
- FastAPI for RESTful API development.
- TensorFlow/Keras for CNN model integration.
- OpenCV and NumPy for image processing and matrix operations.
- Modular architecture for independent testing and development.

## 🔄 End-to-End Processing Pipeline

1. **Image Acquisition:** Upload or capture an image containing a Sudoku puzzle.
2. **Image Preprocessing:** Clean, enhance, and normalize the image using OpenCV.
3. **Grid Detection:** Locate the Sudoku boundaries and correct perspective distortion.
4. **Cell Segmentation:** Divide the detected grid into individual cells.
5. **Digit Recognition:** Use a trained CNN to identify the digits in each cell.
6. **Matrix Reconstruction:** Convert recognized digits into a structured Sudoku matrix.
7. **Constraint Modeling:** Transform the Sudoku matrix into an Exact Cover representation.
8. **Puzzle Solving:** Apply Algorithm X with Dancing Links to find a valid solution.
9. **Solution Rendering:** Map the computed solution back onto the Sudoku grid and display the completed puzzle.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Programming Language | Python |
| Computer Vision | OpenCV |
| Deep Learning | TensorFlow, Keras |
| Neural Network | Convolutional Neural Network |
| Numerical Processing | NumPy |
| Solving Algorithm | Knuth's Algorithm X |
| Data Structure | Dancing Links (DLX) |
| Backend Framework | FastAPI |
| API Server | Uvicorn |

## 🎯 Project Objectives

- Automate Sudoku puzzle recognition from real-world images.
- Combine computer vision and deep learning into a practical AI application.
- Explore Exact Cover Problems and advanced algorithmic optimization.
- Minimize unnecessary search through efficient constraint selection.
- Build a modular, scalable, and extensible AI-powered puzzle-solving system.

**Sudopix is more than a Sudoku solver — it is an intersection of visual intelligence, neural computation, and mathematical problem-solving.**
