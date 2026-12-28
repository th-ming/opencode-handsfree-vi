// Map raw RMS to the logarithmic meter range, about -54 to -12 dBFS.
function rmsToLevel(rms) {
    return rms > 0.002 ? Math.min(1, Math.log(rms / 0.002) / Math.log(125)) : 0;
}

module.exports = { rmsToLevel };
