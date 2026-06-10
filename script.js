document.addEventListener("DOMContentLoaded", () => {
  /* ==========================================
       3D Scroll Architecture Logic
       ========================================== */
  const steps = document.querySelectorAll(".step");
  const totalSteps = steps.length;

  // We use a smoothed scroll value for fluid animation
  let currentScrollY = window.scrollY;
  let targetScrollY = window.scrollY;
  let lastAppliedScrollY = -1;

  window.addEventListener("scroll", () => {
    targetScrollY = window.scrollY;
  });

  function update3DScroll() {
    // Interpolate scroll for butter-smooth effect
    currentScrollY += (targetScrollY - currentScrollY) * 0.08;

    if (Math.abs(targetScrollY - currentScrollY) < 0.5) {
      currentScrollY = targetScrollY;
    }

    if (currentScrollY !== lastAppliedScrollY) {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      let progress = maxScroll > 0 ? currentScrollY / maxScroll : 0;

      // Clamp progress
      if (progress < 0) progress = 0;
      if (progress > 1) progress = 1;

      steps.forEach((step, index) => {
        // Distribute steps evenly across the scroll duration
        const stepCenter = index / (totalSteps - 1);
        const distance = progress - stepCenter;

        // Math for 3D positioning
        const zTransform = distance * 4000;

        // Math for rotation
        const rotateX = distance * -20;
        const rotateY = distance * 10;

        // Math for opacity
        let opacity = 1 - Math.abs(distance) * 3;
        if (opacity < 0) opacity = 0;

        // Apply CSS transforms
        step.style.transform = `translateZ(${zTransform}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

        step.style.opacity = opacity;

        // Manage interaction state
        if (opacity > 0.5 && Math.abs(distance) < 0.2) {
          step.classList.add("active");
        } else {
          step.classList.remove("active");
        }
      });

      // Fade out the scroll prompt as user scrolls
      const prompt = document.querySelector(".scroll-prompt");
      if (prompt) {
        prompt.style.opacity = Math.max(0, 0.7 - progress * 5);
      }

      lastAppliedScrollY = currentScrollY;
    }

    requestAnimationFrame(update3DScroll);
  }

  update3DScroll();

  /* ==========================================
       WebGL-like Particle Sphere Canvas
       ========================================== */
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  let w, h;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  const points = [];
  // Dynamic radius based on screen size
  const radius = Math.min(w, h) * 0.4;
  const totalPoints = 1000; // Dense point cloud

  // Generate points on a sphere using Fibonacci lattice
  for (let i = 0; i < totalPoints; i++) {
    const phi = Math.acos(-1 + (2 * i) / totalPoints);
    const theta = Math.sqrt(totalPoints * Math.PI) * phi;

    points.push({
      baseX: radius * Math.cos(theta) * Math.sin(phi),
      baseY: radius * Math.sin(theta) * Math.sin(phi),
      baseZ: radius * Math.cos(phi),
    });
  }

  let time = 0;

  function drawCanvas() {
    // Clear screen with dark color and slight trail
    ctx.fillStyle = "#030305";
    ctx.fillRect(0, 0, w, h);

    time += 0.002; // Base time rotation

    // We use the smoothed scroll value from the DOM logic
    const scrollOffset = currentScrollY * 0.001;

    const cx = w / 2;
    const cy = h / 2;

    // Rotation angles based on time and scroll
    const rotX = time * 0.8 + scrollOffset;
    const rotY = time * 0.5 - scrollOffset * 0.5;

    // Distortion intensity
    const distortion = 0.05 + Math.abs(targetScrollY - currentScrollY) * 0.0002;

    points.forEach((p) => {
      // Wave distortion effect
      const pulse =
        Math.sin(time * 10 + (p.baseY + p.baseX) * 0.02) * distortion;

      let x = p.baseX * (1 + pulse);
      let y = p.baseY * (1 + pulse);
      let z = p.baseZ * (1 + pulse);

      // 3D Rotation Math
      // Rotate around X axis
      let y1 = y * Math.cos(rotX) - z * Math.sin(rotX);
      let z1 = y * Math.sin(rotX) + z * Math.cos(rotX);

      // Rotate around Y axis
      let x2 = x * Math.cos(rotY) + z1 * Math.sin(rotY);
      let z2 = -x * Math.sin(rotY) + z1 * Math.cos(rotY);

      // 3D Projection
      const fov = 1000;
      // Move object away from camera based on scroll to make it feel expansive
      const zDistance = 500 + currentScrollY * 0.1;
      const scale = fov / (fov + z2 + zDistance);

      const px = cx + x2 * scale;
      const py = cy + y1 * scale;

      // Only draw if in front of camera
      if (scale > 0) {
        // Color depth calculation
        const depth = (z2 + radius) / (radius * 2); // roughly 0 to 1

        // Multi-gradient iridescent coloring based on space and time
        const hue = (time * 80 + depth * 150 + x * 0.3 + y * 0.3) % 360;
        const saturation = 85 + depth * 15; // 85% to 100%
        const lightness = 50 + depth * 20; // 50% to 70%

        // Opacity fades out in the distance
        const alpha = Math.max(0.1, scale * 1.5 - 0.5);

        ctx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`;

        ctx.beginPath();
        // Dynamic point size
        ctx.arc(px, py, Math.max(0.5, scale * 2.5), 0, Math.PI * 2);
        ctx.fill();
      }
    });

    requestAnimationFrame(drawCanvas);
  }

  drawCanvas();

  /* ==========================================
       Form Submission Logic
       ========================================== */
  const form = document.getElementById("contact-form");
  const formMessage = document.getElementById("form-message");
  const submitBtn = form?.querySelector(".glow-btn span");

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const originalText = submitBtn.textContent;
      submitBtn.textContent = "Sending...";
      form.querySelector(".glow-btn").style.pointerEvents = "none";

      const name = document.getElementById("name").value;
      const email = document.getElementById("email").value;
      const message = document.getElementById("message").value;

      try {
        const response = await fetch("/api/telegram", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ name, email, message })
        });

        if (response.ok) {
          formMessage.textContent = "Message received. We will be in touch.";
          formMessage.className = "success";
          form.reset();
        } else {
          formMessage.textContent = "Failed to send message. Please try again.";
          formMessage.className = "error";
        }
      } catch (err) {
        formMessage.textContent = "An error occurred. Please try again.";
        formMessage.className = "error";
      }

      submitBtn.textContent = originalText;
      form.querySelector(".glow-btn").style.pointerEvents = "auto";

      setTimeout(() => {
        formMessage.style.opacity = "0";
        setTimeout(() => {
          formMessage.textContent = "";
          formMessage.className = "";
          formMessage.style.opacity = "1";
        }, 300);
      }, 4000);
    });
  }
});
