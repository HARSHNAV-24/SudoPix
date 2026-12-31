/* ==========================================================================
   SudoPix – Homepage Image Upload, Validation, Preview & Scanning Logic
   ========================================================================== */

(function () {
  "use strict";

  const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
  const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
  const MAX_STORAGE_IMAGE_DIM = 1280; // Keep cached preview friendly for sessionStorage quota
  const MAX_DIRECT_DATA_URL_CHARS = 1800000;

  const MESSAGES = {
    idleTitle: "Hello! I'm Sudo, your Sudoku buddy! 👋",
    idleSub: "Upload a Sudoku image and let's solve it together!",
    dragTitle: "Drop your puzzle here!",
    dragSub: "I'm ready to catch it!",
    readyTitle: "Great! Your Sudoku is ready to scan!",
    readySub: "Tap Scan & Solve when you're ready.",
    scanTitle: "Scanning your Sudoku...",
    scanSub: "Let me scan your Sudoku!",
    successTitle: "Amazing! Your puzzle is solved!",
    successSub: "Opening your solution now!",
    errorTitle: "Oops! Let's try that again.",
    errorSub: "Choose a clear JPG, PNG, or WEBP image."
  };

  let selectedFile = null;
  let previewDataUrl = null;
  let isScanning = false;
  let dragDepth = 0;

  document.addEventListener("DOMContentLoaded", function () {
    const dropzone = document.getElementById("dropzone");
    const previewState = document.getElementById("preview-state");
    const previewFrame = document.getElementById("preview-frame");
    const previewImg = document.getElementById("preview-img");
    const scanOverlay = document.getElementById("scan-overlay");
    const scanStatusText = document.getElementById("scan-status-text");
    const fileNameEl = document.getElementById("file-name");
    const fileSizeEl = document.getElementById("file-size");
    const demoModePill = document.getElementById("demo-mode-pill");

    const fileInput = document.getElementById("file-input");
    const cameraInput = document.getElementById("camera-input");

    const chooseImageBtn = document.getElementById("choose-image-btn");
    const takePhotoBtn = document.getElementById("take-photo-btn");
    const changeImageBtn = document.getElementById("change-image-btn");
    const removeImageBtn = document.getElementById("remove-image-btn");
    const scanSolveBtn = document.getElementById("scan-solve-btn");

    const feedbackBanner = document.getElementById("upload-feedback");
    const feedbackText = document.getElementById("upload-feedback-text");

    if (!dropzone || !fileInput) {
      return;
    }

    // Hide the demo pill automatically once the user connects the live Python backend.
    if (demoModePill && window.SudoPixAPI && !window.SudoPixAPI.CONFIG.DEMO_MODE) {
      demoModePill.hidden = true;
    }

    /**
     * Shows or hides the friendly validation / error message banner.
     */
    function showFeedback(message) {
      if (!feedbackBanner || !feedbackText) {
        return;
      }
      if (!message) {
        feedbackBanner.hidden = true;
        feedbackText.textContent = "";
        return;
      }
      feedbackText.textContent = message;
      feedbackBanner.hidden = false;
    }

    /**
     * Validates image file type (MIME + extension) and size limit (10 MB).
     */
    function validateImageFile(file) {
      if (!file) {
        return { valid: false, error: "Please choose a Sudoku image to upload." };
      }

      const lowerName = (file.name || "").toLowerCase();
      const hasAllowedExt = ALLOWED_EXTENSIONS.some(function (ext) {
        return lowerName.endsWith(ext);
      });
      const hasAllowedMime = file.type
        ? ALLOWED_MIME_TYPES.indexOf(file.type.toLowerCase()) !== -1
        : false;

      // Require either a valid allowed MIME type or (when browser omits MIME) an allowed extension.
      if (!hasAllowedMime && !(file.type === "" && hasAllowedExt)) {
        return {
          valid: false,
          error: "That file isn't a supported image. Please upload a JPG, JPEG, PNG, or WEBP file."
        };
      }

      if (file.size === 0) {
        return {
          valid: false,
          error: "That file looks empty. Please pick a different Sudoku image."
        };
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return {
          valid: false,
          error: "That image is larger than 10 MB. Please choose a smaller photo and try again."
        };
      }

      return { valid: true };
    }

    /**
     * Creates a resized copy of a Data URL only when needed to stay safely inside sessionStorage quota.
     */
    function createStorageSafeDataUrl(dataUrl) {
      return new Promise(function (resolve) {
        if (!dataUrl || dataUrl.length <= MAX_DIRECT_DATA_URL_CHARS) {
          resolve(dataUrl);
          return;
        }

        const img = new Image();
        img.onload = function () {
          try {
            const scale = Math.min(1, MAX_STORAGE_IMAGE_DIM / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              resolve(dataUrl);
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.82));
          } catch (_err) {
            resolve(dataUrl);
          }
        };
        img.onerror = function () {
          resolve(dataUrl);
        };
        img.src = dataUrl;
      });
    }

    /**
     * Reads the selected file and displays the preview card immediately.
     */
    function handleSelectedFile(file) {
      if (isScanning) {
        return;
      }

      const validation = validateImageFile(file);
      if (!validation.valid) {
        showFeedback(validation.error);
        window.SudoPixUI.setRobotState("error", MESSAGES.errorTitle, validation.error);
        return;
      }

      showFeedback("");

      const reader = new FileReader();
      reader.onload = function (event) {
        const resultUrl = event.target && typeof event.target.result === "string" ? event.target.result : "";
        if (!resultUrl) {
          showFeedback("We couldn't preview that image. Please try another file.");
          window.SudoPixUI.setRobotState("error", MESSAGES.errorTitle, MESSAGES.errorSub);
          return;
        }

        selectedFile = file;
        previewDataUrl = resultUrl;

        previewImg.src = resultUrl;
        previewImg.alt = "Preview of " + (file.name || "uploaded Sudoku puzzle");
        fileNameEl.textContent = file.name || "sudoku-photo.jpg";
        fileNameEl.title = file.name || "sudoku-photo.jpg";
        fileSizeEl.textContent = window.SudoPixUI.formatFileSize(file.size);

        dropzone.hidden = true;
        previewState.hidden = false;

        window.SudoPixUI.setRobotState("ready", MESSAGES.readyTitle, MESSAGES.readySub);
      };

      reader.onerror = function () {
        showFeedback("We couldn't read that file. Please try choosing another image.");
        window.SudoPixUI.setRobotState("error", MESSAGES.errorTitle, MESSAGES.errorSub);
      };

      reader.readAsDataURL(file);
    }

    /**
     * Resets the upload card back to its clean initial state.
     */
    function resetToInitialState() {
      if (isScanning) {
        return;
      }

      selectedFile = null;
      previewDataUrl = null;
      fileInput.value = "";
      if (cameraInput) {
        cameraInput.value = "";
      }

      previewImg.removeAttribute("src");
      previewState.hidden = true;
      dropzone.hidden = false;
      previewFrame.classList.remove("is-scanning");
      scanOverlay.hidden = true;
      showFeedback("");

      window.SudoPixUI.setRobotState("idle", MESSAGES.idleTitle, MESSAGES.idleSub);
    }

    /**
     * Toggles the scanning UI overlay and button states.
     */
    function setScanningUI(active) {
      isScanning = active;
      scanSolveBtn.disabled = active;
      changeImageBtn.disabled = active;
      removeImageBtn.disabled = active;
      takePhotoBtn.disabled = active;
      previewFrame.classList.toggle("is-scanning", active);
      scanOverlay.hidden = !active;

      if (active) {
        scanStatusText.textContent = "Scanning your Sudoku...";
        window.SudoPixUI.setRobotState("scanning", MESSAGES.scanTitle, MESSAGES.scanSub);
      }
    }

    /**
     * Runs the simulated (or live API) scan and transfers data to result.html.
     */
    async function handleScanAndSolve() {
      if (isScanning || !selectedFile || !previewDataUrl) {
        return;
      }

      showFeedback("");
      setScanningUI(true);

      const response = await window.SudoPixAPI.solveSudokuImage(selectedFile);

      if (!response || !response.success) {
        setScanningUI(false);
        const friendlyError =
          (response && response.error) || "Something went wrong while scanning. Please try again.";
        showFeedback(friendlyError);
        window.SudoPixUI.setRobotState("error", MESSAGES.errorTitle, friendlyError);
        return;
      }

      window.SudoPixUI.setRobotState("success", MESSAGES.successTitle, MESSAGES.successSub);

      const storageImageUrl = await createStorageSafeDataUrl(previewDataUrl);
      const saveStatus = window.SudoPixUI.saveResultData({
        isDemo: Boolean(response.isDemo),
        original: response.original,
        solution: response.solution,
        fileName: selectedFile.name || "sudoku-puzzle.png",
        fileSize: selectedFile.size || 0,
        imageDataUrl: storageImageUrl,
        imageOmitted: false,
        solvedAt: Date.now()
      });

      if (!saveStatus.saved) {
        setScanningUI(false);
        showFeedback("Your browser blocked temporary storage. Please allow storage and try again.");
        window.SudoPixUI.setRobotState("error", MESSAGES.errorTitle, "Could not open the result page.");
        return;
      }

      // Brief beat so the user sees Sudo smile before moving to the result page.
      window.setTimeout(function () {
        window.location.href = "result.html";
      }, 380);
    }

    // Button bindings
    chooseImageBtn.addEventListener("click", function () {
      fileInput.value = "";
      fileInput.click();
    });

    changeImageBtn.addEventListener("click", function () {
      if (isScanning) {
        return;
      }
      fileInput.value = "";
      fileInput.click();
    });

    removeImageBtn.addEventListener("click", resetToInitialState);

    takePhotoBtn.addEventListener("click", function () {
      if (isScanning) {
        return;
      }
      if (cameraInput) {
        cameraInput.value = "";
        cameraInput.click();
      } else {
        fileInput.value = "";
        fileInput.click();
      }
    });

    scanSolveBtn.addEventListener("click", handleScanAndSolve);

    fileInput.addEventListener("change", function () {
      if (fileInput.files && fileInput.files.length > 0) {
        handleSelectedFile(fileInput.files[0]);
      }
    });

    if (cameraInput) {
      cameraInput.addEventListener("change", function () {
        if (cameraInput.files && cameraInput.files.length > 0) {
          handleSelectedFile(cameraInput.files[0]);
        }
      });
    }

    // Prevent browser from navigating away if a user drops a file near the card
    window.addEventListener("dragover", function (event) {
      event.preventDefault();
    });

    window.addEventListener("drop", function (event) {
      if (!dropzone.contains(event.target)) {
        event.preventDefault();
      }
    });

    // Dropzone drag & drop interactions
    dropzone.addEventListener("dragenter", function (event) {
      event.preventDefault();
      if (isScanning) {
        return;
      }
      dragDepth += 1;
      dropzone.classList.add("is-dragover");
      window.SudoPixUI.setRobotState("drag", MESSAGES.dragTitle, MESSAGES.dragSub);
    });

    dropzone.addEventListener("dragover", function (event) {
      event.preventDefault();
      if (isScanning) {
        return;
      }
      dropzone.classList.add("is-dragover");
    });

    dropzone.addEventListener("dragleave", function (event) {
      event.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) {
        dropzone.classList.remove("is-dragover");
        if (!selectedFile) {
          window.SudoPixUI.setRobotState("idle", MESSAGES.idleTitle, MESSAGES.idleSub);
        }
      }
    });

    dropzone.addEventListener("drop", function (event) {
      event.preventDefault();
      dragDepth = 0;
      dropzone.classList.remove("is-dragover");
      if (isScanning) {
        return;
      }

      const files = event.dataTransfer && event.dataTransfer.files;
      if (files && files.length > 0) {
        handleSelectedFile(files[0]);
      } else {
        showFeedback("We couldn't find an image in what you dropped. Please try again.");
        window.SudoPixUI.setRobotState("error", MESSAGES.errorTitle, MESSAGES.errorSub);
      }
    });

    // Also allow dropping directly onto the dropzone via keyboard click on open space
    dropzone.addEventListener("click", function (event) {
      if (event.target === dropzone) {
        fileInput.value = "";
        fileInput.click();
      }
    });
  });
})();

