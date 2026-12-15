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
    const [, name, , plan, rate, priorVisits, lastVisits, , daysInactive, , favClass, smsDraft] = churnData[i];
    const dropOffPct = priorVisits > 0 ? Math.round(((priorVisits - lastVisits) / priorVisits) * 100) : 0;

    let riskLabel = 'Healthy';
    if (dropOffPct >= 50 || daysInactive >= 14) {
      riskLabel = 'High Risk';
      monthlyRevenueAtRisk += Number(rate) || 0;
      highRiskMembers.push({ name, plan, rate, daysInactive, favClass, smsDraft });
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
      drainClasses.push(`${dayTime} (${format}, ${Math.round(fillRate * 100)}% full, $${netProfit}/wk)`);
    }
  }

  // 3. Call Google AI Studio (Gemini 3.8 Flash) With Anonymized Metrics
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const aiSummary = generateGeminiOwnerBriefing(monthlyRevenueAtRisk, highRiskMembers.length, weeklyPayrollLoss, drainClasses);

  briefingSheet.getRange('A2:E2').setValues([[
    today,
    monthlyRevenueAtRisk,
    highRiskMembers.length,
    weeklyPayrollLoss,
    aiSummary
  ]]);

  // 4. Send Monday-Morning Email Alert With Front-Desk SMS List
  let emailBody = `${aiSummary}\n\n---\nFRONT-DESK COPY-PASTE WIN-BACK TEXTS TODAY:\n`;
  highRiskMembers.slice(0, 5).forEach(m => {
    emailBody += `\n• ${m.name} (${m.plan} - $${m.rate}/mo | ${m.daysInactive}d inactive):\n  "${m.smsDraft}"\n`;
  });

  MailApp.sendEmail(
    Session.getActiveUser().getEmail(),
    `Fitness Pulse AI Alert: $${monthlyRevenueAtRisk}/mo at Risk (${highRiskMembers.length} Members)`,
    emailBody
  );
}

function generateGeminiOwnerBriefing(revAtRisk, riskCount, weeklyLoss, drainClasses) {
  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    return `EXECUTIVE BRIEFING: $${revAtRisk}/mo at risk across ${riskCount} members, and $${weeklyLoss}/wk lost on ${drainClasses.length} underfilled midday classes.`;
  }

  const prompt = `You are a practical boutique fitness retention advisor. Write a crisp 3-bullet Monday morning executive summary (under 110 words, zero jargon) for a studio owner based ONLY on these anonymized metrics:
- Monthly Recurring Revenue at Risk: $${revAtRisk} (${riskCount} members with >=50% visit drop or 14+ days inactive)
- Unprofitable Classes This Week: ${drainClasses.join('; ')} (Total payroll drain: $${weeklyLoss}/week or $${weeklyLoss * 4}/month)
- Channel Insight: Direct members retain at 84% ($1,134 6-mo LTV) vs ClassPass at 22% ($186 6-mo LTV).
Give 1 concrete action for the front desk today and 1 concrete schedule fix.`;

  const url = `https://googleapis.com{apiKey}`;
  const payload = { contents: [{ parts: [{ text: prompt }] }] };
  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch(url, options);
    const json = JSON.parse(response.getContentText());
    return json.candidates[0].content.parts[0].text.trim();
  } catch (e) {
    return `EXECUTIVE BRIEFING: $${revAtRisk}/mo at risk across ${riskCount} members; $${weeklyLoss}/wk payroll drain across ${drainClasses.length} midday classes.`;
  }
}
