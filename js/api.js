/* ==========================================================================
   SudoPix – API & Future Python Backend Integration Layer
   Ready to connect to a Flask or FastAPI backend at POST /api/solve
   ========================================================================== */

(function () {
  "use strict";

  /**
   * Backend Integration Configuration
   * -----------------------------------------------------------------------
   * 1. Keep DEMO_MODE = true while testing the frontend without a server.
   * 2. When your Python backend (Flask / FastAPI) is ready:
   *    - Set DEMO_MODE to false
   *    - Update BASE_URL (e.g. "http://localhost:5000" for Flask
   *      or "http://localhost:8000" for FastAPI)
   *    - Ensure CORS allows requests from your frontend origin
   */
  const API_CONFIG = {
    DEMO_MODE: true,
    BASE_URL: "http://localhost:8000",
    SOLVE_ENDPOINT: "/api/solve",
    FORM_FIELD_NAME: "image",
    TIMEOUT_MS: 20000,
    DEMO_SCAN_DELAY_MS: 2200
  };

  /**
   * Demo Sample Data (Frontend Prototype Only)
   * Kept completely separate from live API request logic.
   */
  const samplePuzzle = [
    [5, 3, 0, 0, 7, 0, 0, 0, 0],
    [6, 0, 0, 1, 9, 5, 0, 0, 0],
    [0, 9, 8, 0, 0, 0, 0, 6, 0],
    [8, 0, 0, 0, 6, 0, 0, 0, 3],
    [4, 0, 0, 8, 0, 3, 0, 0, 1],
    [7, 0, 0, 0, 2, 0, 0, 0, 6],
    [0, 6, 0, 0, 0, 0, 2, 8, 0],
    [0, 0, 0, 4, 1, 9, 0, 0, 5],
    [0, 0, 0, 0, 8, 0, 0, 7, 9]
  ];

  const sampleSolution = [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9]
  ];

  /**
   * Validates that a value is a 9×9 matrix of integers.
   * @param {unknown} matrix
   * @param {boolean} allowZero - True for original puzzle clues (0 = blank).
   * @returns {boolean}
   */
  function isValidSudokuMatrix(matrix, allowZero) {
    if (!Array.isArray(matrix) || matrix.length !== 9) {
      return false;
    }
    const minVal = allowZero ? 0 : 1;
    for (let r = 0; r < 9; r += 1) {
      const row = matrix[r];
      if (!Array.isArray(row) || row.length !== 9) {
        return false;
      }
      for (let c = 0; c < 9; c += 1) {
        const val = row[c];
        if (!Number.isInteger(val) || val < minVal || val > 9) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Validates that the solved matrix matches every given clue in the original matrix.
   * @param {number[][]} original
   * @param {number[][]} solution
   * @returns {boolean}
   */
  function matchesOriginalClues(original, solution) {
    for (let r = 0; r < 9; r += 1) {
      for (let c = 0; c < 9; c += 1) {
        if (original[r][c] !== 0 && original[r][c] !== solution[r][c]) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Validates the JSON structure returned by POST /api/solve.
   * Expected shape:
   * {
   *   "success": true,
   *   "original": [[...9 ints 0-9...], ...9 rows],
   *   "solution": [[...9 ints 1-9...], ...9 rows]
   * }
   */
  function validateSolveResponse(payload) {
    if (!payload || typeof payload !== "object") {
      return { valid: false, error: "We received an unexpected response. Please try again." };
    }

    if (payload.success === false) {
      return {
        valid: false,
        error: "We couldn't find a solvable Sudoku in that image. Try a clearer, well-lit photo."
      };
    }

    if (payload.success !== true) {
      return { valid: false, error: "Something went wrong while reading the puzzle. Please try again." };
    }

    if (!isValidSudokuMatrix(payload.original, true) || !isValidSudokuMatrix(payload.solution, false)) {
      return { valid: false, error: "The puzzle data looks incomplete. Please try another image." };
    }

    if (!matchesOriginalClues(payload.original, payload.solution)) {
      return { valid: false, error: "The solution didn't match the clues. Please try scanning again." };
    }

    return { valid: true };
  }

  /**
   * Clones a 9×9 matrix so callers cannot mutate demo constants.
   */
  function cloneMatrix(matrix) {
    return matrix.map(function (row) {
      return row.slice();
    });
  }

  /**
   * Simulated solver used while DEMO_MODE is enabled.
   */
  function simulateDemoSolve() {
    return new Promise(function (resolve) {
      window.setTimeout(function () {
        resolve({
          success: true,
          isDemo: true,
          original: cloneMatrix(samplePuzzle),
          solution: cloneMatrix(sampleSolution)
        });
      }, API_CONFIG.DEMO_SCAN_DELAY_MS);
    });
  }

  /**
   * Sends the uploaded Sudoku image to the Python backend (POST /api/solve).
   * Returns a normalized result object:
   * - On success: { success: true, isDemo: boolean, original: number[][], solution: number[][] }
   * - On failure: { success: false, error: string }
   *
   * @param {File} imageFile
   * @returns {Promise<object>}
   */
  async function solveSudokuImage(imageFile) {
    if (API_CONFIG.DEMO_MODE) {
      return simulateDemoSolve();
    }

    const endpointUrl = API_CONFIG.BASE_URL.replace(/\/+$/, "") + API_CONFIG.SOLVE_ENDPOINT;
    const formData = new FormData();
    formData.append(API_CONFIG.FORM_FIELD_NAME, imageFile);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(function () {
      controller.abort();
    }, API_CONFIG.TIMEOUT_MS);

    try {
      const response = await fetch(endpointUrl, {
        method: "POST",
        body: formData,
        signal: controller.signal
      });

      if (!response.ok) {
        if (response.status === 400 || response.status === 422) {
          return {
            success: false,
            error: "We couldn't read that Sudoku image. Please try a clearer photo."
          };
        }
        return {
          success: false,
          error: "Our puzzle helper is having trouble right now. Please try again in a moment."
        };
      }

      let payload;
      try {
        payload = await response.json();
      } catch (_parseErr) {
        return {
          success: false,
          error: "We received an unreadable reply from the server. Please try again."
        };
      }

      const validation = validateSolveResponse(payload);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      return {
        success: true,
        isDemo: false,
        original: payload.original,
        solution: payload.solution
      };
    } catch (err) {
      if (err && err.name === "AbortError") {
        return {
          success: false,
          error: "Scanning took a little too long. Please check your connection and try again."
        };
      }
      return {
        success: false,
        error: "We couldn't reach the Sudoku solver. Make sure the server is running and try again."
      };
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  window.SudoPixAPI = {
    CONFIG: API_CONFIG,
    samplePuzzle: samplePuzzle,
    sampleSolution: sampleSolution,
    isValidSudokuMatrix: isValidSudokuMatrix,
    matchesOriginalClues: matchesOriginalClues,
    validateSolveResponse: validateSolveResponse,
    solveSudokuImage: solveSudokuImage
  };
})();

