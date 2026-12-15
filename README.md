# Fitness Pulse — Boutique Studio Retention & Payroll Intelligence Engine

**Target Vertical:** Independent Boutique Fitness Studios (Pilates/Lagree, Boxing/Kickboxing, Indoor Cycling, Boutique HIIT & Barre — 1 to 3 Locations)

## Overview
Independent boutique fitness studios generate rich attendance, membership, and schedule data inside platforms like Mindbody, Momence, Mariana Tek, and Walla—yet critical recurring revenue leaks go unnoticed until members cancel on the 1st of the month.

**Fitness Pulse** turns raw booking software exports into an automated, zero-SaaS-overhead **Owner Command System** using **Google Sheets, Google Apps Script, Google AI Studio (Gemini Flash), and Looker Studio**.

## Core Business Problems Solved
1. **Silent Member Churn:** Flags recurring members whose 30-day attendance drops by ≥ 50% or who have not checked in for 14+ days—before a cancellation request is submitted.
2. **Class-Level Payroll Bleed:** Identifies off-peak midday classes operating below breakeven fill rates relative to fixed instructor pay.
3. **Aggregator Margin Dilution:** Compares true net payout and 90-day retention of direct memberships against third-party aggregators (e.g., ClassPass).

## System Architecture
```text
[Booking Platform: Mindbody / Momence / Mariana Tek / Walla]
       │  (Scheduled CSV Export via Email or Manual Audit Upload)
       ▼
[Google Apps Script Ingestion & Scoring Engine]
       │  • Computes 30-day attendance drop-off % & days inactive
       │  • Calculates net profit/loss per class after instructor payroll
       ▼
[Google Sheets Data Marts]
       ├──► [Google AI Studio / Gemini Flash API] ──► Weekly Owner Briefing & Front-Desk SMS Drafts
       └──► [Looker Studio Executive Dashboard]    ──► Mobile & Desktop KPI Command Center
```

## Repository Structure
- `sample_data/` — Anonymized synthetic studio datasets (`Silent_Churn_Alerts`, `Class_Profitability`, `Channel_Leakage`)
- `apps_script/` — Google Apps Script automation for churn scoring and Monday-morning email alerts
- `prompts/` — Anonymized Gemini Flash prompt templates for executive summaries and member win-back texts
