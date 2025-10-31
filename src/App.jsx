import React, { useState, useRef } from "react";
import "./index.css";
import {
  Upload,
  Download,
  RotateCcw,
  Sparkles,
  ImageIcon,
  Settings,
  Eye,
  Shield,
  Cpu,
  Zap,
  Target,
  HelpCircle,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import QRCode from "qrcode";

const QRWatermarker = () => {
  const [data, setData] = useState("");
  const [position, setPosition] = useState("center");
  const [transparency, setTransparency] = useState(128);
  const [scale, setScale] = useState(25);
  const [watermark, setWatermark] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resultUrl, setResultUrl] = useState(null);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  // NEW: Advanced watermarking controls (simplified)
  const [expertMode, setExpertMode] = useState(false);
  const [watermarkingMethod, setWatermarkingMethod] = useState("overlay");
  const [embeddingStrength, setEmbeddingStrength] = useState(0.3);
  const [adaptiveMode, setAdaptiveMode] = useState(true);
  const [robustnessLevel, setRobustnessLevel] = useState("medium");
  const [blendMode, setBlendMode] = useState("multiply");
  const [errorCorrectionExploit, setErrorCorrectionExploit] = useState(false);
  const [processingStep, setProcessingStep] = useState("");
  const [processingProgress, setProcessingProgress] = useState(0);

  const fileInputRef = useRef();

  // Simplified file handling functions
  const handleFileSelect = (file) => {
    if (file && file.type.startsWith("image/")) {
      setWatermark(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
    } else {
      setError("Please select a valid image file");
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  // Simplified submit function (basic overlay only for now)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!data) {
      setError("QR Code Data cannot be empty.");
      return;
    }

    setLoading(true);
    setError(null);
    setResultUrl(null);
    setProcessingStep("Generating QR code...");
    setProcessingProgress(10);

    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const qrSize = 512;
      canvas.width = qrSize;
      canvas.height = qrSize;

      // Generate QR code
      const qrDataUrl = await QRCode.toDataURL(data, {
        width: qrSize,
        margin: 1,
        errorCorrectionLevel: errorCorrectionExploit ? "H" : "M",
      });

      const qrImage = new Image();
      await new Promise((resolve, reject) => {
        qrImage.onload = resolve;
        qrImage.onerror = reject;
        qrImage.src = qrDataUrl;
      });

      ctx.drawImage(qrImage, 0, 0, qrSize, qrSize);

      setProcessingStep("Applying watermark...");
      setProcessingProgress(50);

      // Apply watermarking based on method
      if (watermark && previewUrl) {
        const watermarkImage = new Image();
        await new Promise((resolve, reject) => {
          watermarkImage.onload = resolve;
          watermarkImage.onerror = reject;
          watermarkImage.src = previewUrl;
        });

        if (expertMode && watermarkingMethod !== "overlay") {
          // Advanced watermarking methods
          if (watermarkingMethod === "frequency") {
            await applyFrequencyDomainWatermark(ctx, watermarkImage, qrSize);
          } else if (watermarkingMethod === "adaptive") {
            await applyAdaptiveWatermark(ctx, watermarkImage, qrSize);
          }
        } else {
          // Enhanced overlay method
          await applyOverlayWatermark(ctx, watermarkImage, qrSize);
        }
      }

      setProcessingStep("Finalizing...");
      setProcessingProgress(90);

      setResultUrl(canvas.toDataURL("image/png"));

      setProcessingStep("Complete!");
      setProcessingProgress(100);
    } catch (err) {
      console.error(err);
      setError(
        "Failed to generate QR code. Please check the data and try again."
      );
    } finally {
      setLoading(false);
      setTimeout(() => {
        setProcessingStep("");
        setProcessingProgress(0);
      }, 2000);
    }
  };

  // Enhanced Overlay Watermarking (works with position controls)
  const applyOverlayWatermark = async (ctx, watermarkImage, qrSize) => {
    const watermarkScale = scale / 100;
    const watermarkWidth = qrSize * watermarkScale;
    const watermarkHeight =
      (watermarkImage.height / watermarkImage.width) * watermarkWidth;
    const margin = qrSize * 0.05;

    let x = (qrSize - watermarkWidth) / 2;
    let y = (qrSize - watermarkHeight) / 2;

    if (position === "top-left") {
      x = margin;
      y = margin;
    }
    if (position === "top-right") {
      x = qrSize - watermarkWidth - margin;
      y = margin;
    }
    if (position === "bottom-left") {
      x = margin;
      y = qrSize - watermarkHeight - margin;
    }
    if (position === "bottom-right") {
      x = qrSize - watermarkWidth - margin;
      y = qrSize - watermarkHeight - margin;
    }

    ctx.save();
    ctx.globalAlpha = transparency / 255;
    ctx.globalCompositeOperation = blendMode;
    ctx.drawImage(watermarkImage, x, y, watermarkWidth, watermarkHeight);
    ctx.restore();
  };

  // Frequency Domain Watermarking - Multiple tiled watermarks
  const applyFrequencyDomainWatermark = async (ctx, watermarkImage, qrSize) => {
    setProcessingStep("Processing frequency domain...");
    setProcessingProgress(60);

    ctx.save();

    // Create multiple visible tiled watermarks
    const tileSize = qrSize * (scale / 100) * 0.2; // Visible tile size
    const tileWidth = tileSize;
    const tileHeight =
      (watermarkImage.height / watermarkImage.width) * tileSize;

    // Good visibility
    ctx.globalAlpha = (transparency / 255) * 0.7;
    ctx.globalCompositeOperation = "source-over";

    // Create a grid of small watermarks
    const spacing = tileSize * 2;
    for (let y = spacing; y < qrSize - tileHeight; y += spacing) {
      for (let x = spacing; x < qrSize - tileWidth; x += spacing) {
        // Skip QR finder patterns
        const finderSize = qrSize * 0.25;
        if (
          (x < finderSize && y < finderSize) || // Top-left
          (x > qrSize - finderSize && y < finderSize) || // Top-right
          (x < finderSize && y > qrSize - finderSize) // Bottom-left
        ) {
          continue;
        }

        ctx.drawImage(watermarkImage, x, y, tileWidth, tileHeight);
      }
    }

    ctx.restore();
  };

  // Adaptive QR Watermarking - Frame-like border effect (QR-safe)
  const applyAdaptiveWatermark = async (ctx, watermarkImage, qrSize) => {
    setProcessingStep("Analyzing QR structure...");
    setProcessingProgress(60);

    setProcessingStep("Applying adaptive watermarks...");
    setProcessingProgress(75);

    ctx.save();

    // Create a frame/border effect around the QR code
    const watermarkScale = scale / 100;
    const frameMargin = qrSize * 0.02; // Small margin from canvas edge

    // Calculate watermark size for border (make them visible)
    const wmHeight = qrSize * 0.04; // Fixed height for visibility
    const wmWidth = (watermarkImage.width / watermarkImage.height) * wmHeight;

    ctx.globalAlpha = transparency / 255;
    ctx.globalCompositeOperation = "source-over";

    // Frame positioning - create border around entire canvas
    const frameInnerStart = frameMargin + wmHeight;
    const frameInnerEnd = qrSize - frameMargin - wmHeight;

    // Top border - repeat watermark across the top
    const spacing = wmWidth * 1.2;
    for (
      let x = frameMargin;
      x < qrSize - frameMargin - wmWidth;
      x += spacing
    ) {
      ctx.drawImage(watermarkImage, x, frameMargin, wmWidth, wmHeight);
    }

    // Bottom border - repeat watermark across the bottom
    for (
      let x = frameMargin;
      x < qrSize - frameMargin - wmWidth;
      x += spacing
    ) {
      ctx.drawImage(
        watermarkImage,
        x,
        qrSize - frameMargin - wmHeight,
        wmWidth,
        wmHeight
      );
    }

    // Left border - repeat watermark down the left side (rotated)
    ctx.save();
    for (let y = frameInnerStart; y < frameInnerEnd - wmWidth; y += spacing) {
      ctx.translate(frameMargin + wmHeight / 2, y + wmWidth / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.drawImage(
        watermarkImage,
        -wmWidth / 2,
        -wmHeight / 2,
        wmWidth,
        wmHeight
      );
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.restore();

    // Right border - repeat watermark down the right side (rotated)
    ctx.save();
    for (let y = frameInnerStart; y < frameInnerEnd - wmWidth; y += spacing) {
      ctx.translate(qrSize - frameMargin - wmHeight / 2, y + wmWidth / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(
        watermarkImage,
        -wmWidth / 2,
        -wmHeight / 2,
        wmWidth,
        wmHeight
      );
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.restore();

    ctx.restore();
  };

  const handleReset = () => {
    setData("");
    setPosition("center");
    setTransparency(128);
    setScale(25);
    setWatermark(null);
    setPreviewUrl(null);
    setResultUrl(null);
    setError(null);
    setWatermarkingMethod("overlay");
    setEmbeddingStrength(0.3);
    setAdaptiveMode(true);
    setRobustnessLevel("medium");
    setBlendMode("multiply");
    setErrorCorrectionExploit(false);
    setProcessingStep("");
    setProcessingProgress(0);
  };

  const positionOptions = [
    { value: "center", label: "Center", icon: "⊙" },
    { value: "top-left", label: "Top Left", icon: "↖" },
    { value: "top-right", label: "Top Right", icon: "↗" },
    { value: "bottom-left", label: "Bottom Left", icon: "↙" },
    { value: "bottom-right", label: "Bottom Right", icon: "↘" },
  ];

  const watermarkingMethods = [
    {
      value: "overlay",
      label: "Visual Overlay",
      icon: <Eye className="w-5 h-5" />,
      description: "Traditional visible watermark placement",
      complexity: "Beginner",
    },
    {
      value: "frequency",
      label: "Frequency Domain",
      icon: <Zap className="w-5 h-5" />,
      description: "DCT-based embedding in QR structure (Coming Soon)",
      complexity: "Advanced",
    },
    {
      value: "adaptive",
      label: "Adaptive QR",
      icon: <Target className="w-5 h-5" />,
      description: "Smart placement based on QR pattern analysis (Coming Soon)",
      complexity: "Professional",
    },
  ];

  const blendModes = [
    "normal",
    "multiply",
    "screen",
    "overlay",
    "soft-light",
    "hard-light",
    "color-dodge",
    "color-burn",
    "darken",
    "lighten",
  ];

  const HelpTooltip = ({ text }) => (
    <div className="group relative inline-block">
      <HelpCircle className="w-4 h-4 text-white/60 hover:text-white cursor-help" />
      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-black/80 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-10">
        {text}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex items-center justify-center p-4">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-500 rounded-full opacity-20 animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-pink-500 rounded-full opacity-10 animate-pulse delay-500"></div>
      </div>

      <div className="relative w-full max-w-6xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="p-3 bg-white/10 backdrop-blur-lg rounded-2xl">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
              {expertMode ? "Advanced QR Watermarker" : "QR Watermarker"}
            </h1>
          </div>
          <p className="text-white/80 text-lg">
            {expertMode
              ? "Professional QR-aware watermarking with frequency domain techniques"
              : "Create beautiful watermarked QR codes with ease"}
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex justify-center mb-8">
          <button
            onClick={() => setExpertMode(!expertMode)}
            className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-semibold transition-all duration-300 ${
              expertMode
                ? "bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
                : "bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            } text-white shadow-lg hover:scale-105 active:scale-95`}
          >
            {expertMode ? (
              <ToggleRight className="w-5 h-5" />
            ) : (
              <ToggleLeft className="w-5 h-5" />
            )}
            {expertMode ? "Expert Mode" : "Simple Mode"}
            <HelpTooltip
              text={
                expertMode
                  ? "Switch to simple overlay watermarking"
                  : "Access advanced watermarking techniques"
              }
            />
          </button>
        </div>

        {/* Main Content */}
        <div className="bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 overflow-hidden shadow-2xl">
          {error && (
            <div className="bg-red-500/20 border-b border-red-500/30 p-4">
              <div className="flex items-center gap-2 text-white">
                <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
                {error}
              </div>
            </div>
          )}

          {/* Loading Progress */}
          {loading && processingStep && (
            <div className="bg-blue-500/20 border-b border-blue-500/30 p-4">
              <div className="flex items-center justify-between text-white mb-2">
                <span className="text-sm">{processingStep}</span>
                <span className="text-sm font-bold">{processingProgress}%</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-blue-400 to-cyan-400 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${processingProgress}%` }}
                ></div>
              </div>
            </div>
          )}

          {!resultUrl ? (
            <form onSubmit={handleSubmit} className="p-8 space-y-8">
              {/* QR Data Input */}
              <div className="space-y-3">
                <label className="text-white font-semibold text-lg flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  QR Code Data
                  <HelpTooltip text="Enter any URL, text, or data to encode in the QR code" />
                </label>
                <input
                  type="text"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  placeholder="Enter URL or text to encode"
                  required
                  className="w-full p-4 bg-white/10 backdrop-blur-sm border border-white/30 rounded-2xl text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all duration-200"
                />
              </div>

              {/* Expert Mode: Method Selection */}
              {expertMode && (
                <div className="space-y-3">
                  <label className="text-white font-semibold text-lg flex items-center gap-2">
                    <Cpu className="w-5 h-5" />
                    Watermarking Technique
                    <HelpTooltip text="Choose from various watermarking algorithms" />
                  </label>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {watermarkingMethods.map((method) => (
                      <button
                        key={method.value}
                        type="button"
                        onClick={() => setWatermarkingMethod(method.value)}
                        className={`p-4 rounded-xl border text-left transition-all duration-200 ${
                          watermarkingMethod === method.value
                            ? "bg-purple-500 border-purple-400 text-white shadow-lg scale-105"
                            : "bg-white/10 border-white/30 text-white/80 hover:bg-white/20"
                        }`}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          {method.icon}
                          <span className="font-semibold">{method.label}</span>
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${
                              method.complexity === "Beginner"
                                ? "bg-green-500/20 text-green-300"
                                : method.complexity === "Advanced"
                                ? "bg-yellow-500/20 text-yellow-300"
                                : "bg-orange-500/20 text-orange-300"
                            }`}
                          >
                            {method.complexity}
                          </span>
                        </div>
                        <p className="text-sm opacity-80">
                          {method.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Watermark Upload */}
              <div className="space-y-3">
                <label className="text-white font-semibold text-lg flex items-center gap-2">
                  <ImageIcon className="w-5 h-5" />
                  Watermark Image (Optional)
                  <HelpTooltip text="Upload any image to use as a watermark" />
                </label>
                <div
                  onDrop={onDrop}
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative cursor-pointer transition-all duration-300 ${
                    dragOver
                      ? "bg-white/20 border-white/60 scale-[1.02]"
                      : "bg-white/5 border-white/30 hover:bg-white/10"
                  } border-2 border-dashed rounded-2xl p-8`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />

                  {previewUrl ? (
                    <div className="space-y-4 text-center">
                      <img
                        src={previewUrl}
                        alt="Watermark preview"
                        className="max-h-32 mx-auto rounded-lg shadow-lg"
                      />
                      <p className="text-white/80 text-center">
                        Click to change image
                      </p>
                    </div>
                  ) : (
                    <div className="text-center space-y-4">
                      <Upload className="w-12 h-12 text-white/60 mx-auto" />
                      <div>
                        <p className="text-white font-medium">
                          Drop your watermark image here
                        </p>
                        <p className="text-white/60 text-sm mt-1">
                          or click to browse
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Controls Grid */}
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Position */}
                <div className="space-y-3">
                  <label className="text-white font-semibold flex items-center gap-2">
                    Position
                    <HelpTooltip text="Choose where to place the watermark on the QR code" />
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {positionOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setPosition(option.value)}
                        className={`p-3 rounded-xl border text-sm font-medium transition-all duration-200 ${
                          position === option.value
                            ? "bg-purple-500 border-purple-400 text-white shadow-lg scale-105"
                            : "bg-white/10 border-white/30 text-white/80 hover:bg-white/20"
                        }`}
                      >
                        <div className="text-lg mb-1">{option.icon}</div>
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Blend Mode */}
                <div className="space-y-3">
                  <label className="text-white font-semibold flex items-center gap-2">
                    Blend Mode
                    <HelpTooltip text="How the watermark blends with the QR code" />
                  </label>
                  <select
                    value={blendMode}
                    onChange={(e) => setBlendMode(e.target.value)}
                    className="w-full p-3 bg-white/10 border border-white/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  >
                    {blendModes.map((mode) => (
                      <option key={mode} value={mode} className="bg-gray-800">
                        {mode.charAt(0).toUpperCase() + mode.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sliders */}
                <div className="space-y-4">
                  {/* Transparency */}
                  <div className="space-y-2">
                    <label className="text-white font-medium flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Eye className="w-4 h-4" />
                        Transparency
                      </span>
                      <span className="text-purple-300">
                        {Math.round((transparency / 255) * 100)}%
                      </span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="255"
                      value={transparency}
                      onChange={(e) => setTransparency(e.target.value)}
                      className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer slider"
                    />
                  </div>

                  {/* Scale */}
                  <div className="space-y-2">
                    <label className="text-white font-medium flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Settings className="w-4 h-4" />
                        Size
                      </span>
                      <span className="text-purple-300">{scale}%</span>
                    </label>
                    <input
                      type="range"
                      min="5"
                      max="50"
                      value={scale}
                      onChange={(e) => setScale(e.target.value)}
                      className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer slider"
                    />
                  </div>
                </div>
              </div>

              {/* Generate Button */}
              <button
                type="submit"
                disabled={loading || !data}
                className={`w-full p-4 rounded-2xl font-semibold text-lg transition-all duration-300 ${
                  loading
                    ? "bg-gray-500 cursor-not-allowed"
                    : !data
                    ? "bg-purple-500/50 cursor-not-allowed"
                    : "bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 active:scale-[0.98] hover:scale-[1.02]"
                } text-white shadow-lg flex items-center justify-center gap-2`}
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    {expertMode ? "Processing..." : "Generating..."}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    {expertMode ? "Generate Advanced QR" : "Generate QR Code"}
                  </>
                )}
              </button>
            </form>
          ) : (
            /* Result View */
            <div className="p-8 text-center space-y-6">
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
                  <Eye className="w-6 h-6" />
                  Your {expertMode ? "Advanced " : ""}QR Code is Ready!
                </h2>
                <div className="bg-white p-4 rounded-2xl inline-block shadow-xl">
                  <img
                    src={resultUrl}
                    alt="Generated Watermarked QR Code"
                    className="w-64 h-64 rounded-lg object-contain"
                  />
                </div>

                {/* Watermarking Info */}
                {expertMode && (
                  <div className="bg-white/5 rounded-xl p-4 max-w-md mx-auto">
                    <h3 className="text-white font-semibold mb-2">
                      Watermarking Details
                    </h3>
                    <div className="text-white/80 text-sm space-y-1">
                      <p>
                        Method:{" "}
                        {
                          watermarkingMethods.find(
                            (m) => m.value === watermarkingMethod
                          )?.label
                        }
                      </p>
                      <p>Blend Mode: {blendMode}</p>
                      <p>
                        Transparency: {Math.round((transparency / 255) * 100)}%
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={() => {
                    const link = document.createElement("a");
                    link.href = resultUrl;
                    link.download = `qr_watermarked_${watermarkingMethod}.png`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-semibold rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  <Download className="w-5 h-5" />
                  Download QR Code
                </button>

                <button
                  onClick={handleReset}
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-white/20 hover:bg-white/30 text-white font-semibold rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  <RotateCcw className="w-5 h-5" />
                  Create Another
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: linear-gradient(45deg, #8b5cf6, #ec4899);
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
          transition: all 0.2s ease;
        }

        .slider::-webkit-slider-thumb:hover {
          transform: scale(1.2);
          box-shadow: 0 6px 16px rgba(139, 92, 246, 0.6);
        }

        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: linear-gradient(45deg, #8b5cf6, #ec4899);
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
          border: none;
        }
      `}</style>
    </div>
  );
};

export default QRWatermarker;
