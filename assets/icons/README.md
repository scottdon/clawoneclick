# Icons for ClawOneClick

## Required Icon Sizes:

### Windows (.ico):
- 16x16, 32x32, 48x48, 256x256 pixels
- File: `icon.ico`

### macOS (.icns):
- 16x16, 32x32, 64x64, 128x128, 256x256, 512x512, 1024x1024 pixels
- File: `icon.icns`

### Linux (.png):
- 16x16, 32x32, 48x48, 64x64, 128x128, 256x256, 512x512 pixels
- File: `icon.png`

## For Development (Placeholders):
Use these commands to create placeholder icons:

```bash
# Create placeholder PNG (512x512)
convert -size 512x512 gradient:purple-blue icon.png

# Create Windows ICO from PNG
convert icon.png -define icon:auto-resize=16,32,48,256 icon.ico

# Create macOS ICNS (requires iconutil on macOS)
# For now, use PNG on all platforms
```

## Design Notes:
- Logo: Claw mark + "C" for ClawOneClick
- Colors: Purple (#8b5cf6) to Blue (#6366f1) gradient
- Style: Modern, clean, recognizable