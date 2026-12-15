function runFitnessPulseWeeklyAudit() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const churnSheet = ss.getSheetByName('Silent_Churn_Alerts');
  const classSheet = ss.getSheetByName('Class_Profitability');
  const briefingSheet = ss.getSheetByName('AI_Executive_Briefing');

  // 1. Score Silent Churn Risk
  const churnData = churnSheet.getDataRange().getValues();
  const highRiskMembers = [];
  let monthlyRevenueAtRisk = 0;

  for (let i = 1; i < churnData.length; i++) {
    const [, name, , plan, rate, priorVisits, lastVisits, , daysInactive, , , smsDraft] = churnData[i];
    const dropOffPct = priorVisits > 0 ? Math.round(((priorVisits - lastVisits) / priorVisits) * 100) : 0;

    let riskLabel = 'Healthy';
    if (dropOffPct >= 50 || daysInactive >= 14) {
      riskLabel = 'High Risk';
      monthlyRevenueAtRisk += Number(rate) || 0;
      highRiskMembers.push({ name, plan, rate, daysInactive, smsDraft });
    } else if (dropOffPct >= 30 || daysInactive >= 10) {
      riskLabel = 'Medium Risk';
    }

    churnSheet.getRange(i + 1, 8).setValue(dropOffPct / 100).setNumberFormat('0%');
    churnSheet.getRange(i + 1, 10).setValue(riskLabel);
  }

  // 2. Score Class Payroll Profitability
  const classData = classSheet.getDataRange().getValues();
  const drainClasses = [];
  let weeklyPayrollLoss = 0;

  for (let j = 1; j < classData.length; j++) {
    const [, dayTime, , format, , capacity, booked, , revenue, pay] = classData[j];
    const fillRate = capacity > 0 ? (booked / capacity) : 0;
    const netProfit = (Number(revenue) || 0) - (Number(pay) || 0);
    const status = netProfit < 0 ? 'Payroll Drain' : 'High Profit';

    classSheet.getRange(j + 1, 8).setValue(fillRate).setNumberFormat('0%');
    classSheet.getRange(j + 1, 11).setValue(netProfit);
    classSheet.getRange(j + 1, 12).setValue(status);

    if (netProfit < 0) {
      weeklyPayrollLoss += Math.abs(netProfit);
      drainClasses.push(`${dayTime} (${format})`);
    }
  }

  // 3. Populate Executive Briefing Row for Looker Studio
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const topNames = highRiskMembers.slice(0, 3).map(m => `${m.name} ($${m.rate}/mo)`).join(', ');
  const summaryText = `EXECUTIVE BRIEFING (${today}): ${highRiskMembers.length} recurring members ($${monthlyRevenueAtRisk}/mo) show ≥50% attendance drop-offs—priority front-desk texts: ${topNames}. Meanwhile, ${drainClasses.length} midday classes (${drainClasses.join('; ')}) are operating below breakeven, draining $${weeklyPayrollLoss}/week ($${weeklyPayrollLoss * 4}/mo) in fixed instructor payroll. Consolidating 2 midday slots saves ~$${weeklyPayrollLoss * 4}/mo immediately.`;

  briefingSheet.getRange('A2:E2').setValues([[
    today,
    monthlyRevenueAtRisk,
    highRiskMembers.length,
    weeklyPayrollLoss,
    summaryText
  ]]);

  // 4. Send Monday-Morning Email Alert
  const recipient = Session.getActiveUser().getEmail();
  MailApp.sendEmail(
    recipient,
    `Fitness Pulse Alert: $${monthlyRevenueAtRisk}/mo at Risk (${highRiskMembers.length} Members)`,
    summaryText
  );
}
