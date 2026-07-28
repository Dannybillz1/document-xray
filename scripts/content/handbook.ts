/**
 * Content for the flagship demo document: a realistic multi-section company
 * handbook, long enough to produce many retrieval chunks across many pages.
 *
 * This matters for the demo: a short document collapses into one chunk, so the
 * highlight covers the whole page and the "pinpoint the evidence" moment is
 * lost. Facts are deliberately specific and scattered across distant sections
 * so retrieval has to actually find them.
 */

export type Section = { heading: string; paragraphs: string[] }

export const HANDBOOK_TITLE = 'Northwind Analytics — Employee Handbook 2026'

export const HANDBOOK_SECTIONS: Section[] = [
  {
    heading: '1. Purpose and scope',
    paragraphs: [
      'This handbook sets out the terms, expectations and entitlements that apply to all employees of Northwind Analytics Limited, registered in England and Wales under company number 08841207. It applies to permanent staff, fixed-term staff and apprentices from their first day of employment.',
      'Where a written contract of employment conflicts with this handbook, the contract takes precedence. Contractors engaged through an agency are covered only by the sections on security, confidentiality and site access.',
      'This handbook is not itself contractual and may be amended by the company with thirty days written notice to all staff. The current version is always available on the internal wiki, and the version in force is identified by its revision date on the final page.',
    ],
  },
  {
    heading: '2. Working hours and flexibility',
    paragraphs: [
      'Standard working hours are 37.5 per week, exclusive of an unpaid lunch break of one hour. Core collaboration hours are 10:00 to 15:00 UK time, during which all staff are expected to be contactable.',
      'Outside core hours employees may arrange their schedule to suit their circumstances, provided contracted hours are met across the week and commitments to colleagues and clients are honoured. Managers may not require attendance outside core hours except for pre-agreed on-call rotations.',
      'Compressed hours, where the weekly total is worked across four days, are available on request after twelve months service. Requests are considered against team coverage and are refused only for the eight statutory business reasons, with written justification.',
      'Time recording is required only for staff working on client projects billed by the hour. All other staff are trusted to manage their time without timesheets.',
    ],
  },
  {
    heading: '3. Remote and hybrid working',
    paragraphs: [
      'Northwind operates a hybrid model. Employees are expected in the Leeds office a minimum of eight days per calendar month, of which at least two must fall on a Wednesday to coincide with team planning.',
      'Fully remote arrangements are available for roles designated remote-eligible by the department head. Laboratory, facilities and reception roles are not remote-eligible for obvious reasons of physical presence.',
      'Employees working remotely from outside the United Kingdom for more than fifteen consecutive working days must obtain written approval from both their manager and the People team, as this creates tax and right-to-work obligations for the company.',
      'The company provides each remote worker with a laptop, an external monitor, a keyboard and a one-time home office allowance of 450 GBP, claimable within the first three months of employment. Equipment remains the property of Northwind Analytics and must be returned within fourteen days of the employment ending.',
    ],
  },
  {
    heading: '4. Annual leave and public holidays',
    paragraphs: [
      'The annual leave entitlement is 27 days per holiday year, in addition to the eight statutory public holidays in England and Wales. The holiday year runs from 1 April to 31 March.',
      'Entitlement increases by one day for each complete two years of continuous service, to a maximum of 32 days. The increase takes effect at the start of the holiday year following the anniversary.',
      'A maximum of five days may be carried into the following holiday year and must be used before 30 June, after which untaken carried leave is forfeited. Carry-over above five days is granted only where leave could not be taken because of long-term sickness or maternity, paternity or adoption leave.',
      'Leave requests should be submitted at least twice as far in advance as the length of the leave requested. Requests of ten days or more require four weeks notice and are subject to team coverage.',
      'Northwind additionally closes between Christmas and New Year. These days are granted in addition to the annual entitlement and are not deducted from it.',
    ],
  },
  {
    heading: '5. Sickness and medical appointments',
    paragraphs: [
      'Employees unable to attend work through illness must notify their manager by 09:30 on the first day of absence, by telephone or direct message, not by email.',
      'Self-certification covers absences of up to seven calendar days. Absences of eight days or more require a fit note from a general practitioner, submitted to the People team within a further seven days.',
      'Company sick pay is paid at full salary for the first twelve weeks of absence in any rolling twelve-month period, and at half salary for a further twelve weeks, inclusive of Statutory Sick Pay. Thereafter only Statutory Sick Pay applies.',
      'Routine medical and dental appointments should be arranged outside core hours where practical. Antenatal appointments, and appointments relating to a disability or to gender-affirming care, are paid time off and are not required to be made up.',
    ],
  },
  {
    heading: '6. Family leave',
    paragraphs: [
      'Maternity leave is available for up to 52 weeks. Northwind enhances the statutory position by paying full salary for the first 18 weeks, followed by Statutory Maternity Pay for the remainder of the paid period.',
      'Paternity and partner leave is six weeks at full salary, which may be taken in up to three separate blocks within the first year after birth or placement.',
      'Adoption leave mirrors maternity leave in both duration and enhancement. Shared parental leave is supported and enhanced pay is allocated proportionally between the parents where both are employed by Northwind.',
      'Employees returning from any period of family leave of more than 26 weeks are entitled to a phased return over four weeks at full pay, working 60 per cent of contracted hours.',
    ],
  },
  {
    heading: '7. Pay, pensions and expenses',
    paragraphs: [
      'Salaries are paid monthly on the 25th, or on the preceding working day where the 25th falls on a weekend or public holiday. Payslips are issued electronically two working days in advance.',
      'Salary reviews take place annually each July, effective from 1 August. Reviews consider market benchmarks, individual contribution and internal parity. There is no automatic cost-of-living increase.',
      'The company pension scheme is administered by a third-party provider. Northwind contributes 8 per cent of qualifying earnings where the employee contributes 4 per cent or more, and 5 per cent otherwise. Employees are auto-enrolled after three months and may opt out at any time.',
      'Business expenses must be submitted within 60 days of being incurred, with an itemised receipt. Claims submitted later than 60 days are paid only at the discretion of the Finance Director.',
      'Reasonable home internet costs are reimbursable up to 35 GBP per month for remote-designated staff. Co-working space membership requires prior written approval and is capped at 250 GBP per month.',
    ],
  },
  {
    heading: '8. Travel',
    paragraphs: [
      'Rail travel should be booked at least seven days in advance where the journey is known. Standard class is the default; first class may be booked only where it is cheaper than the standard fare available at the time of booking.',
      'Air travel is economy class for flights under six hours and premium economy for longer flights. Business class requires Director approval and is normally reserved for journeys immediately preceding client-facing work.',
      'Mileage in a private vehicle is reimbursed at 45 pence per mile for the first 10,000 miles in a tax year and 25 pence per mile thereafter, in line with HMRC approved rates.',
      'Overnight subsistence is capped at 40 GBP per day within the United Kingdom and 60 GBP per day internationally, excluding accommodation. Alcohol is not reimbursable.',
    ],
  },
  {
    heading: '9. Information security',
    paragraphs: [
      'All company devices must have full-disk encryption enabled and an automatic screen lock of no more than five minutes. Personal devices may not be used to store client data under any circumstances.',
      'Access to client systems requires the company virtual private network. Public wireless networks may be used only with the VPN active and never for administrative access to production systems.',
      'Passwords must be unique per service and stored in the company password manager. Multi-factor authentication is mandatory for email, source control, cloud infrastructure and the password manager itself.',
      'Suspected security incidents, including lost devices and suspicious messages, must be reported to the security team within one hour of discovery, regardless of the time of day. There is no penalty for reporting an incident that turns out to be benign; there are consequences for concealing one.',
      'Client data may be retained only for the duration of the engagement plus 90 days, after which it must be deleted and the deletion recorded in the processing register.',
    ],
  },
  {
    heading: '10. Conduct and grievances',
    paragraphs: [
      'Northwind expects professional, respectful conduct at all times, including in written communication and at company social events. Harassment, discrimination and bullying are treated as gross misconduct.',
      'Concerns should first be raised informally with a manager where the employee feels able to do so. Where that is not appropriate, a formal grievance may be submitted in writing to the People team, who must acknowledge it within three working days and hold a hearing within ten.',
      'Employees have the right to be accompanied at any formal grievance or disciplinary hearing by a colleague or a trade union representative.',
      'The disciplinary procedure follows the ACAS Code of Practice: investigation, written notification, a hearing, a decision, and a right of appeal to a manager not previously involved. Appeals must be submitted within five working days of the written decision.',
    ],
  },
  {
    heading: '11. Learning and development',
    paragraphs: [
      'Each employee has an annual training budget of 1,500 GBP, which may be spent on courses, conferences, books or professional membership. Unspent budget does not carry over.',
      'Study leave of up to five days per year is available for approved professional qualifications, in addition to the training budget. Where the company funds a qualification costing more than 3,000 GBP, a proportional repayment applies if the employee leaves within 18 months of completion.',
      'Every employee is entitled to one day per month, taken as whole days, for self-directed learning. These days are not deducted from annual leave and are not expected to produce deliverables.',
      'Internal mentoring is available on request and is matched by the People team each quarter.',
    ],
  },
  {
    heading: '12. Leaving the company',
    paragraphs: [
      'The notice period is one month for employees with less than two years service, two months from two years, and three months for roles at Principal level and above.',
      'Accrued but untaken annual leave is paid in lieu on the final payslip. Leave taken in excess of the accrued entitlement is deducted from final pay.',
      'All company property — laptops, monitors, access cards, and any client materials — must be returned within fourteen days of the last working day. The company may withhold an amount equal to the replacement cost from final pay where property is not returned.',
      'Exit interviews are offered to every leaver and are optional. Notes are anonymised and reviewed quarterly by the leadership team.',
      'References provided by Northwind confirm job title, dates of employment and reason for leaving. Character or performance references are given only at the discretion of a Director.',
    ],
  },
]
