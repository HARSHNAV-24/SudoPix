/* ==========================================================================
   SudoPix – Result Page Logic
   Dynamic 9×9 Sudoku Grid, Celebration, Original Image Preview & PNG Download
   ========================================================================== */

(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const resultLayout = document.getElementById("result-layout");
    const emptyState = document.getElementById("empty-state");
    const gridEl = document.getElementById("sudoku-grid");

    const origThumbImg = document.getElementById("original-thumb-img");
    const origThumbFallback = document.getElementById("original-thumb-fallback");
    const mobileOrigImg = document.getElementById("mobile-original-img");
    const mobileOrigFallback = document.getElementById("mobile-original-fallback");
    const viewOriginalBtn = document.getElementById("view-original-btn");
    const modalOrigImg = document.getElementById("modal-original-img");
    const modalOrigFilename = document.getElementById("orig-modal-filename");

    const downloadBtn = document.getElementById("download-btn");
    const solveAnotherBtn = document.getElementById("solve-another-btn");
    const changeImageResultBtn = document.getElementById("change-image-result-btn");
    const downloadToast = document.getElementById("download-toast");

    if (!resultLayout || !emptyState || !gridEl) {
      return;
    }

    const stored = window.SudoPixUI.loadResultData();
    const isValidData =
      stored &&
      window.SudoPixAPI.isValidSudokuMatrix(stored.original, true) &&
      window.SudoPixAPI.isValidSudokuMatrix(stored.solution, false) &&
      window.SudoPixAPI.matchesOriginalClues(stored.original, stored.solution);

    if (!isValidData) {
      resultLayout.hidden = true;
      emptyState.hidden = false;
      return;
    }

    resultLayout.hidden = false;
    emptyState.hidden = true;

    // Trigger an immediate joyful celebration jump & sparkle burst when result loads!
    const robotStage = document.getElementById("robot-stage");
    if (robotStage) {
      robotStage.classList.add("is-cheering");
      window.setTimeout(function () {
        robotStage.classList.remove("is-cheering");
      }, 900);
    }

    // Configure uploaded image preview (desktop card, mobile collapsible section, modal).
    const hasImagePreview =
      typeof stored.imageDataUrl === "string" && stored.imageDataUrl.indexOf("data:image/") === 0;

    if (hasImagePreview) {
      const labelName = stored.fileName || "Your uploaded Sudoku photo";
      origThumbImg.src = stored.imageDataUrl;
      origThumbImg.alt = "Uploaded Sudoku puzzle: " + labelName;
      origThumbImg.hidden = false;
      origThumbFallback.hidden = true;

      mobileOrigImg.src = stored.imageDataUrl;
      mobileOrigImg.alt = "Uploaded Sudoku puzzle: " + labelName;
      mobileOrigImg.hidden = false;
      mobileOrigFallback.hidden = true;

      modalOrigImg.src = stored.imageDataUrl;
      modalOrigImg.alt = "Full view of uploaded Sudoku puzzle: " + labelName;
      modalOrigFilename.textContent = labelName;
      viewOriginalBtn.disabled = false;
    } else {
      origThumbImg.hidden = true;
      origThumbFallback.hidden = false;
      mobileOrigImg.hidden = true;
      mobileOrigFallback.hidden = false;
      viewOriginalBtn.hidden = true;
    }

    // Remember currently selected cell for interactive row/column/box highlighting.
    let selectedCellKey = null;

    /**
     * Highlights the tapped cell's row, column, 3×3 box, and matching digits.
     */
    function highlightPeers(targetRow, targetCol, targetValue) {
      const key = targetRow + "-" + targetCol;
      const cells = gridEl.querySelectorAll(".sudoku-cell");

      if (selectedCellKey === key) {
        selectedCellKey = null;
        cells.forEach(function (c) {
          c.classList.remove("is-selected", "is-peer", "is-same-num");
        });
        return;
      }

      selectedCellKey = key;
      const boxRow = Math.floor(targetRow / 3);
      const boxCol = Math.floor(targetCol / 3);

      cells.forEach(function (c) {
        const r = Number(c.getAttribute("data-row"));
        const col = Number(c.getAttribute("data-col"));
        const val = Number(c.getAttribute("data-value"));

        c.classList.remove("is-selected", "is-peer", "is-same-num");

        if (r === targetRow && col === targetCol) {
          c.classList.add("is-selected");
        } else if (val === targetValue) {
          c.classList.add("is-same-num");
        } else if (
          r === targetRow ||
          col === targetCol ||
          (Math.floor(r / 3) === boxRow && Math.floor(col / 3) === boxCol)
        ) {
          c.classList.add("is-peer");
        }
      });
    }

    /**
     * Dynamically builds the interactive 9×9 HTML Sudoku grid with proper ARIA roles
     * and staggered reveal animation for generated numbers.
     */
    function renderSudokuGrid(original, solution) {
      gridEl.innerHTML = "";
      let revealIndex = 0;

      for (let r = 0; r < 9; r += 1) {
        for (let c = 0; c < 9; c += 1) {
          const isOriginal = original[r][c] !== 0;
          const value = solution[r][c];

          const cell = document.createElement("div");
          cell.className = "sudoku-cell";
          cell.setAttribute("role", "gridcell");
          cell.setAttribute("tabindex", "0");
          cell.setAttribute("data-row", String(r));
          cell.setAttribute("data-col", String(c));
          cell.setAttribute("data-value", String(value));
          cell.setAttribute(
            "aria-label",
            "Row " +
              (r + 1) +
              ", column " +
              (c + 1) +
              ": " +
              value +
              (isOriginal ? " (original number)" : " (solution number)")
          );

          if (c === 8) {
            cell.classList.add("col-end");
          } else if (c === 2 || c === 5) {
            cell.classList.add("box-right");
          }

          if (r === 8) {
            cell.classList.add("row-end");
          } else if (r === 2 || r === 5) {
            cell.classList.add("box-bottom");
          }

          const span = document.createElement("span");
          span.className = "cell-value";
          span.textContent = String(value);

          if (isOriginal) {
            cell.classList.add("sudoku-cell--original");
          } else {
            cell.classList.add("sudoku-cell--solution");
            // Cap delay gently so the full board feels crisp and responsive.
            const delayMs = Math.min(revealIndex * 18, 860);
            cell.style.setProperty("--reveal-delay", delayMs + "ms");
            revealIndex += 1;
          }

          cell.addEventListener("click", function () {
            highlightPeers(r, c, value);
          });

          cell.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              highlightPeers(r, c, value);
            }
          });

          cell.appendChild(span);
          gridEl.appendChild(cell);
        }
      }
    }

    /**
     * Generates a clean, crisp, rounded rectangle path on a Canvas 2D context.
     */
    function drawRoundedRect(ctx, x, y, width, height, radius) {
      const r = Math.min(radius, width / 2, height / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + width, y, x + width, y + height, r);
      ctx.arcTo(x + width, y + height, x, y + height, r);
      ctx.arcTo(x, y + height, x, y, r);
      ctx.arcTo(x, y, x + width, y, r);
      ctx.closePath();
    }

    /**
     * Renders the solved Sudoku onto a high-resolution Canvas and triggers PNG download.
     */
    function downloadSolutionPng() {
      const width = 960;
      const height = 1140;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        return;
      }

      // Soft pastel lavender gradient background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, "#F1EBFF");
      bgGrad.addColorStop(0.5, "#FAF8FF");
      bgGrad.addColorStop(1, "#DDEEFF");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Rounded white card frame
      ctx.save();
      ctx.shadowColor = "rgba(86, 60, 168, 0.12)";
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 12;
      drawRoundedRect(ctx, 56, 48, width - 112, height - 96, 36);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.restore();

      drawRoundedRect(ctx, 56, 48, width - 112, height - 96, 36);
      ctx.strokeStyle = "#D9CDF7";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Header: SudoPix brand name
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '800 50px "Nunito", "Poppins", "Segoe UI", sans-serif';
      const sudoWidth = ctx.measureText("Sudo").width;
      const pixWidth = ctx.measureText("Pix").width;
      const startX = width / 2 - (sudoWidth + pixWidth) / 2;

      ctx.textAlign = "left";
      ctx.fillStyle = "#30215C";
      ctx.fillText("Sudo", startX, 118);
      ctx.fillStyle = "#7955E8";
      ctx.fillText("Pix", startX + sudoWidth, 118);

      ctx.textAlign = "center";
      ctx.font = '700 22px "Nunito", "Poppins", "Segoe UI", sans-serif';
      ctx.fillStyle = "#756B91";
      ctx.fillText("Snap. Scan. Solve.", width / 2, 160);

      // Draw 9×9 Sudoku Grid
      const gridSize = 720;
      const cellSize = gridSize / 9;
      const gridX = (width - gridSize) / 2;
      const gridY = 216;

      ctx.save();
      drawRoundedRect(ctx, gridX, gridY, gridSize, gridSize, 18);
      ctx.clip();

      for (let r = 0; r < 9; r += 1) {
        for (let c = 0; c < 9; c += 1) {
          const x = gridX + c * cellSize;
          const y = gridY + r * cellSize;
          const isOriginal = stored.original[r][c] !== 0;

          ctx.fillStyle = isOriginal ? "#F4EEFF" : "#FFFFFF";
          ctx.fillRect(x, y, cellSize, cellSize);

          ctx.font = isOriginal
            ? '800 42px "Nunito", "Poppins", "Segoe UI", sans-serif'
            : '700 40px "Nunito", "Poppins", "Segoe UI", sans-serif';
          ctx.fillStyle = isOriginal ? "#30215C" : "#6B44E5";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(stored.solution[r][c]), x + cellSize / 2, y + cellSize / 2 + 2);
        }
      }

      // Thin grid hairlines
      ctx.strokeStyle = "#DFD5F7";
      ctx.lineWidth = 2;
      for (let i = 1; i < 9; i += 1) {
        if (i % 3 === 0) {
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(gridX + i * cellSize, gridY);
        ctx.lineTo(gridX + i * cellSize, gridY + gridSize);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(gridX, gridY + i * cellSize);
        ctx.lineTo(gridX + gridSize, gridY + i * cellSize);
        ctx.stroke();
      }

      // Bold 3×3 subgrid dividers
      ctx.strokeStyle = "#5940A8";
      ctx.lineWidth = 4.5;
      for (let i = 3; i < 9; i += 3) {
        ctx.beginPath();
        ctx.moveTo(gridX + i * cellSize, gridY);
        ctx.lineTo(gridX + i * cellSize, gridY + gridSize);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(gridX, gridY + i * cellSize);
        ctx.lineTo(gridX + gridSize, gridY + i * cellSize);
        ctx.stroke();
      }
      ctx.restore();

      // Outer grid rounded border
      drawRoundedRect(ctx, gridX, gridY, gridSize, gridSize, 18);
      ctx.strokeStyle = "#30215C";
      ctx.lineWidth = 6;
      ctx.stroke();

      // Legend below grid
      const legendY = gridY + gridSize + 56;
      // Original swatch
      drawRoundedRect(ctx, 260, legendY - 16, 32, 32, 8);
      ctx.fillStyle = "#F4EEFF";
      ctx.fill();
      ctx.strokeStyle = "#BFA9F4";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = '800 18px "Nunito", "Poppins", "Segoe UI", sans-serif';
      ctx.fillStyle = "#30215C";
      ctx.textAlign = "center";
      ctx.fillText("5", 276, legendY + 1);
      ctx.textAlign = "left";
      ctx.font = '700 22px "Nunito", "Poppins", "Segoe UI", sans-serif';
      ctx.fillStyle = "#756B91";
      ctx.fillText("Original numbers", 304, legendY + 1);

      // Solution swatch
      drawRoundedRect(ctx, 514, legendY - 16, 32, 32, 8);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = "#8F6FF5";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = '700 18px "Nunito", "Poppins", "Segoe UI", sans-serif';
      ctx.fillStyle = "#6B44E5";
      ctx.textAlign = "center";
      ctx.fillText("4", 530, legendY + 1);
      ctx.textAlign = "left";
      ctx.font = '700 22px "Nunito", "Poppins", "Segoe UI", sans-serif';
      ctx.fillStyle = "#756B91";
      ctx.fillText("Solution numbers", 558, legendY + 1);

      // Download PNG
      const link = document.createElement("a");
      link.download = "SudoPix-Solution.png";
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (downloadToast) {
        downloadToast.textContent = "Saved as SudoPix-Solution.png!";
        downloadToast.hidden = false;
        window.setTimeout(function () {
          downloadToast.hidden = true;
        }, 3200);
      }
    }

    /**
     * Clears stored image & result data and returns cleanly to the homepage.
     */
    function solveAnother() {
      window.SudoPixUI.clearResultData();
      window.location.href = "index.html";
    }

    renderSudokuGrid(stored.original, stored.solution);

    if (downloadBtn) {
      downloadBtn.addEventListener("click", downloadSolutionPng);
    }

    if (solveAnotherBtn) {
      solveAnotherBtn.addEventListener("click", solveAnother);
    }

    if (changeImageResultBtn) {
      changeImageResultBtn.addEventListener("click", solveAnother);
    }
  });
})();

