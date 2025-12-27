window.hudSet = (d) => {
  if (!d) return;

  if (d.mapTimeText != null)
    document.getElementById('mapTime').textContent = d.mapTimeText;

  if (d.questText != null)
    document.getElementById('questText').textContent = d.questText;

  if (d.bonusText != null)
    document.getElementById('bonusText').textContent = d.bonusText;

  if (d.voiceMode != null)
    document.getElementById('voiceMode').textContent = d.voiceMode;

  if (d.cashChip != null)
    document.getElementById('cashChip').textContent = d.cashChip;

  if (d.roleChip != null)
    document.getElementById('roleChip').textContent = d.roleChip;
};
