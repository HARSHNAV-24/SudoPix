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
<<<<<<< HEAD
    DEMO_MODE: false,
    BASE_URL: "",
=======
    DEMO_MODE: true,
    BASE_URL: "http://localhost:8000",
>>>>>>> origin/main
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

<<<<<<< HEAD
  /** POSTs to the backend; throws an Error carrying the server's message. */
  async function post(path, body, headers) {
    const controller = new AbortController();
    const timer = window.setTimeout(function () { controller.abort(); }, API_CONFIG.TIMEOUT_MS);
    try {
      const res = await fetch(API_CONFIG.BASE_URL + path, { method: "POST", body: body, headers: headers, signal: controller.signal });
      const data = await res.json().catch(function () { return {}; });
      if (!res.ok) {
        throw new Error(typeof data.detail === "string" ? data.detail : "The solver had a problem. Please try again.");
      }
      return data;
    } finally {
      window.clearTimeout(timer);
    }
  }

  /** Editable review of the recognised digits; resolves with a result or a cancel. */
  function review(file, found) {
    return new Promise(function (resolve) {
      const box = document.createElement("div");
      box.className = "modal-backdrop";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-label", "Check the digits");
      box.innerHTML = '<div class="modal-dialog" style="max-height:92vh;overflow:auto;text-align:center">' +
        '<h2 class="modal-title">Check the digits</h2><p class="modal-subtitle">Compare with your photo. Yellow cells are uncertain.</p>' +
        '<img alt="Your photo" style="max-width:100%;max-height:30vh">' +
        '<div data-grid style="display:grid;grid-template-columns:repeat(9,1fr);max-width:360px;margin:12px auto"></div>' +
        '<p data-msg role="alert"></p><button type="button" class="btn btn-primary" data-ok>Solve</button> ' +
        '<button type="button" class="btn btn-ghost" data-no>Cancel</button></div>';
      const url = URL.createObjectURL(file);
      box.querySelector("img").src = url;
      const inputs = [];
      const msg = box.querySelector("[data-msg]");
      let accepted = "";
      found.grid.forEach(function (row, r) {
        row.forEach(function (v, c) {
          const input = document.createElement("input");
          input.inputMode = "numeric";
          input.maxLength = 1;
          input.value = v || "";
          input.setAttribute("aria-label", "Row " + (r + 1) + ", column " + (c + 1));
          const low = found.low.some(function (x) { return x[0] === r && x[1] === c; });
          input.style.cssText = "width:100%;aspect-ratio:1;box-sizing:border-box;text-align:center;font-weight:700;color:#30215C;padding:0;border:1px solid #BFA9F4;background:" + (low ? "#FFE58A" : "#FFF");
          if (c === 2 || c === 5) input.style.borderRight = "3px solid #5940A8";
          if (r === 2 || r === 5) input.style.borderBottom = "3px solid #5940A8";
          input.addEventListener("input", function () { input.value = input.value.replace(/[^1-9]/g, ""); });
          inputs.push(input);
          box.querySelector("[data-grid]").appendChild(input);
        });
      });
      function done(result) {
        URL.revokeObjectURL(url);
        box.remove();
        resolve(result);
      }
      box.querySelector("[data-no]").addEventListener("click", function () {
        done({ success: false, error: "Review cancelled. Tap Scan & Solve to try again." });
      });
      const ok = box.querySelector("[data-ok]");
      ok.addEventListener("click", async function () {
        const grid = [];
        for (let r = 0; r < 9; r += 1) {
          grid.push(inputs.slice(r * 9, r * 9 + 9).map(function (i) { return Number(i.value) || 0; }));
        }
        ok.disabled = true;
        try {
          const out = await post(API_CONFIG.SOLVE_ENDPOINT, JSON.stringify({ grid: grid }), { "Content-Type": "application/json" });
          inputs.forEach(function (i) { i.style.outline = ""; });
          if (!out.success) {
            msg.textContent = out.message;
            (out.conflicts || []).forEach(function (x) { inputs[x[0] * 9 + x[1]].style.outline = "3px solid #E0457B"; });
          } else if (!out.unique && accepted !== JSON.stringify(grid)) {
            accepted = JSON.stringify(grid);
            msg.textContent = "More than one solution exists. " + out.note + " Fix a digit, or press Solve again to show one.";
          } else {
            const check = validateSolveResponse(out);
            done(check.valid ? { success: true, isDemo: false, original: out.original, solution: out.solution } : { success: false, error: check.error });
          }
        } catch (err) {
          msg.textContent = err.message;
        }
        ok.disabled = false;
      });
      document.body.appendChild(box);
      ok.focus();
    });
  }

=======
  /**
   * Sends the uploaded Sudoku image to the Python backend (POST /api/solve).
   * Returns a normalized result object:
   * - On success: { success: true, isDemo: boolean, original: number[][], solution: number[][] }
   * - On failure: { success: false, error: string }
   *
   * @param {File} imageFile
   * @returns {Promise<object>}
   */
>>>>>>> origin/main
  async function solveSudokuImage(imageFile) {
    if (API_CONFIG.DEMO_MODE) {
      return simulateDemoSolve();
    }
<<<<<<< HEAD
    const formData = new FormData();
    formData.append(API_CONFIG.FORM_FIELD_NAME, imageFile);
    try {
      return await review(imageFile, await post("/api/recognize", formData));
    } catch (err) {
      return { success: false, error: err.name === "AbortError" ? "Scanning took too long. Please try again." : err.message };
=======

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
>>>>>>> origin/main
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

