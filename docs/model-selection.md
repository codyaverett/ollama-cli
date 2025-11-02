# Model Selection Guide

Choosing the right Ollama model for your needs.

## Quick Recommendations

| Use Case | Recommended Model | VRAM | Context | Notes |
|----------|------------------|------|---------|-------|
| **General Chat** | llama3.2:3b | ~2GB | 128K | Best balance |
| **Tool Calling** | llama3.2:3b | ~2GB | 128K | Reliable, fast |
| **Complex Tools** | llama3.1:8b | ~5GB | 128K | Most capable |
| **Limited VRAM** | qwen2.5:1.5b | ~1GB | 32K | Fast but poor tools |
| **Code Tasks** | qwen2.5-coder:7b | ~4GB | 32K | Specialized |

## Understanding Model Specifications

### Model Naming Convention

```
model-name:size-quantization
    ↓        ↓        ↓
llama3.2   :3b     -q4_0
```

- **model-name**: Model family (llama3.2, qwen2.5, etc.)
- **size**: Parameter count (1.5b, 3b, 7b, 8b, etc.)
- **quantization**: Precision level (optional)

### Parameter Sizes

**1-2B Parameters:**
- Fastest inference
- Minimal VRAM (~1-2GB)
- Limited reasoning ability
- Poor tool calling
- ❌ Not recommended for tool calling

**3-4B Parameters:**
- Fast inference
- Moderate VRAM (~2-3GB)
- Good reasoning
- ✅ Reliable tool calling
- ✅ **Recommended for most users**

**7-8B Parameters:**
- Slower inference
- Higher VRAM (~4-6GB)
- Excellent reasoning
- ✅ Best tool calling
- ✅ Complex multi-step tasks

**13B+ Parameters:**
- Slowest inference
- High VRAM (~8-12GB)
- Superior reasoning
- ✅ Most sophisticated tasks
- May be overkill for simple automation

## Model Families

### Llama 3.x Series

**llama3.2:3b** ⭐ Recommended
```bash
ollama pull llama3.2:3b
```
- Context: 128K tokens
- VRAM: ~2GB
- Strong tool calling
- Great for browser automation
- Good instruction following

**llama3.1:8b** (Advanced)
```bash
ollama pull llama3.1:8b
```
- Context: 128K tokens
- VRAM: ~5GB
- Excellent tool calling
- Multi-step reasoning
- Best for complex workflows

**llama3.2:1b** (Not Recommended)
```bash
ollama pull llama3.2:1b
```
- Too small for reliable tool calling
- Use only for simple text tasks

### Qwen 2.5 Series

**qwen2.5:7b**
```bash
ollama pull qwen2.5:7b
```
- Context: 32K tokens
- VRAM: ~4GB
- Good general performance
- Decent tool calling

**qwen2.5:1.5b** (Speed Priority)
```bash
ollama pull qwen2.5:1.5b
```
- Context: 32K tokens
- VRAM: ~1GB
- Very fast
- ❌ Poor tool calling - not recommended with MCP

**qwen2.5-coder:7b** (Code Specialized)
```bash
ollama pull qwen2.5-coder:7b
```
- Context: 32K tokens
- Optimized for code
- Good for development tasks

### Other Models

**mistral:7b**
```bash
ollama pull mistral:7b
```
- Context: 32K tokens
- VRAM: ~4GB
- Good instruction following
- Moderate tool calling

**gemma2:9b**
```bash
ollama pull gemma2:9b
```
- Context: 8K tokens
- Limited context (caution!)
- Good performance when in context

## Quantization Levels

Quantization reduces model size and memory usage at the cost of some accuracy.

### Available Quantizations

```bash
# Full precision (largest, best quality)
ollama pull llama3.2:3b

# Q8: 8-bit quantization (slight reduction)
ollama pull llama3.2:3b-q8_0

# Q6: 6-bit quantization (good balance)
ollama pull llama3.2:3b-q6_k

# Q5: 5-bit quantization (smaller, still good)
ollama pull llama3.2:3b-q5_0
ollama pull llama3.2:3b-q5_k_m

# Q4: 4-bit quantization (much smaller)
ollama pull llama3.2:3b-q4_0
ollama pull llama3.2:3b-q4_k_m

# Q3: 3-bit quantization (not recommended)
ollama pull llama3.2:3b-q3_k_m
```

### Quantization Recommendations

| Priority | Quantization | Size vs Original | Quality |
|----------|-------------|------------------|---------|
| **Quality** | Q8_0 or none | 100% / 100% | Best |
| **Balanced** | Q5_K_M | ~60% | Very good |
| **Size** | Q4_K_M | ~50% | Good |
| **Minimal** | Q4_0 | ~45% | Acceptable |

**For tool calling:** Use Q5_K_M or better to maintain reasoning quality.

## Checking Model Information

### View Model Details

```bash
ollama show llama3.2:3b
```

Shows:
- Architecture
- Parameters
- Context length
- Quantization level
- Model file size

### List Installed Models

```bash
ollama list
```

Shows all locally available models with sizes.

### Model Disk Usage

```bash
# Models stored here:
ls -lh ~/.ollama/models/

# Check total usage
du -sh ~/.ollama/models/
```

## Performance Comparison

### Inference Speed (Approximate)

On Apple M1 Max (32GB unified memory):

| Model | Tokens/sec | First Token | Notes |
|-------|-----------|-------------|-------|
| llama3.2:1b | ~100 | <1s | Too fast, poor quality |
| llama3.2:3b | ~50-70 | 1-2s | ⭐ Best balance |
| llama3.1:8b | ~25-35 | 2-3s | High quality |
| qwen2.5:1.5b | ~120 | <1s | Fast but poor tools |
| qwen2.5:7b | ~30-40 | 2-3s | Good alternative |

*Performance varies by hardware*

### Tool Calling Reliability

Based on testing with Playwright MCP:

| Model | Simple Tasks | Multi-Step | Navigation | Reasoning |
|-------|-------------|-----------|------------|-----------|
| llama3.2:1b | ❌ Poor | ❌ Poor | ❌ Poor | ❌ Poor |
| qwen2.5:1.5b | ⚠️ Spotty | ❌ Poor | ❌ Poor | ⚠️ Basic |
| llama3.2:3b | ✅ Good | ✅ Good | ✅ Good | ✅ Good |
| llama3.1:8b | ✅ Excellent | ✅ Excellent | ✅ Excellent | ✅ Excellent |
| qwen2.5:7b | ✅ Good | ✅ Good | ⚠️ Fair | ✅ Good |

## Model Selection Workflow

### Step 1: Check Your VRAM

```bash
# macOS
system_profiler SPDisplaysDataType | grep VRAM

# Linux (NVIDIA)
nvidia-smi

# Linux (general)
free -h
```

### Step 2: Choose Based on VRAM

**< 2GB:** Start with qwen2.5:1.5b, but expect poor tool calling
```bash
ollama pull qwen2.5:1.5b
```

**2-4GB:** Use llama3.2:3b ⭐
```bash
ollama pull llama3.2:3b
```

**4-8GB:** Use llama3.1:8b for best quality
```bash
ollama pull llama3.1:8b
```

**8GB+:** Try larger models or multiple simultaneously
```bash
ollama pull llama3.1:70b  # If you have 32GB+
```

### Step 3: Test Performance

```bash
deno task dev chat -m llama3.2:3b

# Try a tool calling task:
You: Navigate to example.com and take a screenshot
```

### Step 4: Adjust if Needed

**If too slow:**
- Try quantized version (q4_k_m)
- Use smaller model
- Close other applications

**If poor tool calling:**
- Use larger model (3b → 8b)
- Use less quantized version (q4 → q5 or none)
- Be more explicit in prompts

## Switching Models

### During Chat

```bash
# Start with one model
deno task dev chat -m llama3.2:3b

# Exit and start with different model
deno task dev chat -m llama3.1:8b
```

### Set Default Model

```bash
# Use models command
deno task dev models

# Select a default model
# This persists in ~/.ollama-cli/config.json
```

### Per-Session Model

```bash
# Always specify with -m flag
deno task dev chat -m qwen2.5:7b
```

## Advanced: Running Multiple Models

### Model Preloading

```bash
# Preload models into memory
ollama run llama3.2:3b "hello"
ollama run llama3.1:8b "hello"

# Now both are loaded and ready
```

### Context Switching

Ollama automatically manages loaded models:
- Keeps recent models in memory
- Unloads least-recently-used when memory is needed
- First request after unload has loading delay

## Recommended Setups

### Development Machine (8-16GB VRAM)
```bash
# Primary: Fast general use
ollama pull llama3.2:3b

# Secondary: Complex tasks
ollama pull llama3.1:8b

# Specialized: Code tasks
ollama pull qwen2.5-coder:7b
```

### Laptop (4-8GB VRAM)
```bash
# Primary: Best balance
ollama pull llama3.2:3b

# Backup: When 3b is too slow
ollama pull llama3.2:3b-q4_k_m
```

### Low-End Machine (2-4GB VRAM)
```bash
# Primary: Quantized for speed
ollama pull llama3.2:3b-q4_k_m

# Experimental: Very fast but limited
ollama pull qwen2.5:1.5b
```

## Model Management

### Remove Unused Models

```bash
# List models
ollama list

# Remove specific model
ollama rm llama3.1:70b

# Free up space
```

### Update Models

```bash
# Pull latest version
ollama pull llama3.2:3b

# Ollama handles versioning automatically
```

## Benchmarking

### Test Your Setup

```bash
# Simple benchmark script
deno task dev chat -m llama3.2:3b

# Test cases:
You: Count from 1 to 10
You: Navigate to google.com and describe what you see
You: What is 25 * 37?
```

Time each response and check accuracy.

### Compare Models

Create a test script:
```bash
#!/bin/bash
for model in llama3.2:3b llama3.1:8b qwen2.5:7b; do
  echo "Testing $model..."
  time deno task dev chat -m $model <<< "Navigate to example.com and take a screenshot"
done
```

## Summary

**For most users:** Start with `llama3.2:3b`
- Good balance of speed and capability
- Reliable tool calling
- Reasonable VRAM requirements

**For best quality:** Use `llama3.1:8b`
- If you have 5-8GB VRAM available
- For complex multi-step operations
- When accuracy matters more than speed

**For limited resources:** Try `llama3.2:3b-q4_k_m`
- Quantized for smaller size
- Still maintains reasonable quality
- Much faster than full 8b model

---

Next: [MCP Integration Guide](./mcp-integration.md) - Add more tool servers
