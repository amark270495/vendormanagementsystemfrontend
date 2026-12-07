// src/components/msa-wo/ReferralTemplateDefinition.js
import { createDefaultTemplate, DEFAULT_LOGO_URL } from './MSATemplateDefinition';

export const REFERRAL_TEMPLATE_ID = 'TPL-REFERRAL-PO-TAPROOT-202612';

export const REFERRAL_PACKAGE_OPTIONS = [
  {
    value: 'MSA_WO',
    label: '1) Referral Agreement And PO',
    documentType: 'REFERRAL_PO',
    pageCount: 8,
    description: 'Complete 8-page package (7-page Agency Referral Agreement + 1-page Purchase Order).',
  },
  {
    value: 'MSA',
    label: '2) Referral Agreement Only',
    documentType: 'REFERRAL_ONLY',
    pageCount: 7,
    description: '7-page Agency Referral Agreement without Appendix A Purchase Order.',
  },
  {
    value: 'WO',
    label: '3) PO Only',
    documentType: 'REFERRAL_PO_ONLY',
    pageCount: 1,
    description: '1-page Appendix A: Purchase Order under an existing Agency Referral Agreement.',
  },
];

export const createReferralPages = () => JSON.parse(JSON.stringify(REFERRAL_PAGES));

export const createReferralTemplate = () => ({
  ...createDefaultTemplate(),
  templateId: REFERRAL_TEMPLATE_ID,
  templateFamily: 'referral',
  templateName: 'Taproot Agency Referral Agreement + Purchase Order',
  packageMode: 'MSA_WO',
  logoUrl: DEFAULT_LOGO_URL,
  footerText: '317 Ranch Road 620 South, Suite 302F | Austin, TX 78734 | 512-919-4001 | info@taproot-solutions.com',
  styleConfig: {
    ...createDefaultTemplate().styleConfig,
    marginTop: 21,
    marginBottom: 18,
    marginLeft: 20,
    marginRight: 20,
    fontFamily: 'Calibri, "Segoe UI", Arial, sans-serif',
    fontSize: 10.5,
    lineHeight: 1.05,
    titleSize: 12,
    logoWidth: 50,
    logoMaxHeight: 14,
    headerTop: 4.5,
    footerFontSize: 8,
    footerRuleWidth: 0,
    footerBottom: 6.5,
    pageWidth: 215.9,
    pageHeight: 279.4,
  },
  documentData: {
    ...createDefaultTemplate().documentData,
    agreementDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    vendorSignDate: '',
    taprootSignDate: '',
  },
  pages: createReferralPages(),
});

const REFERRAL_PAGES = [
  {
    "id": "referral-page-1",
    "part": "MSA",
    "blocks": [
      {
        "id": "referral-p1-block-1",
        "type": "html",
        "html": "<h1 class=\"doc-main-title referral-content\">AGENCY REFERRAL AGREEMENT</h1>"
      },
      {
        "id": "referral-p1-block-2",
        "type": "html",
        "html": "<p class=\"referral-content\">THIS AGREEMENT is between, Taproot Solutions Inc (\"TAPROOT\") with offices at 317 Ranch Road 620 South, Suite 302F, Austin, TX 78734 and <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"VENDOR_NAME\">Vendor name</span> (Agency) with offices at <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"COMPANY_ADDRESS\">Vendor address</span>.</p>"
      },
      {
        "id": "referral-p1-block-3",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>1. Services.</strong> Under the terms of this Agreement, Agency is a broker providing recruitment services or resource referrals. At the request of TAPROOT, Agency will refer consultants to TAPROOT for services provided to our Client. TAPROOT shall hire or contract with such referred consultants on its payroll as W2 employees or as hourly contractors/consultants. Agency and TAPROOT agree that the exchange of information with regard to the referred candidate will not violate any relevant Equal Employment Opportunity and/or Americans with Disabilities Act provisions, Texas Penal Code Chapter 36 and Texas Government Code Chapter 572 regulations. Both parties acknowledge that each is an equal opportunity employer making decisions without regard or consideration for an individual’s race, color, religion, sex, age, national origin, ancestry, marital status, physical or mental disability or other protected status. TAPROOT and Agency expressly agree that the Agency is an independent contractor and is not an employee of TAPROOT and is not entitled to any rights, benefits or privileges provided by TAPROOT or its Client to their employees.</p>"
      },
      {
        "id": "referral-p1-block-4",
        "type": "html",
        "html": "<p class=\"referral-content\">Each referred consultant shall be a part of a Purchase Order reflecting among other things, Name of Candidate, Rate payable to Agency and Client Name.</p>"
      },
      {
        "id": "referral-p1-block-5",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>2. Fees.</strong> Fees are payable to Agency on a contingency basis in the event that a candidate requested by TAPROOT and referred by Agency is hired directly as an employee or consultant by TAPROOT or any of its affiliates or its clients. If TAPROOT’s Client makes an offer of employment to such introduced Agency candidates outside of its contract with TAPROOT, TAPROOT shall have no liability or obligation to Agency regarding the placement. TAPROOT’s obligations to pay any fees to Agency only exist while Candidate is employed by TAPROOT and is providing services at Client. Agency acknowledges that TAPROOT is not liable for multiple search firm fees for the same candidate. If duplicate resumes are received from competing search firms for the same candidate, the firm that has received candidate authorization and presented the candidate first to TAPROOT will be entitled to the fee.</p>"
      },
      {
        "id": "referral-p1-block-6",
        "type": "html",
        "html": "<p class=\"referral-content\">Referral fees are payable to the Agency solely for legitimate recruitment and candidate referral services expressly requested and authorized by TAPROOT and performed in accordance with this Agreement and an executed Purchase Order.</p>"
      },
      {
        "id": "referral-p1-block-7",
        "type": "html",
        "html": "<p class=\"referral-content\">Such fees shall be based exclusively on the eligible, approved, and paid service hours of the referred candidate, as specified in the applicable Purchase Order.</p>"
      },
      {
        "id": "referral-p1-block-8",
        "type": "html",
        "html": "<p class=\"referral-content\">No referral fee shall constitute compensation for obtaining, securing, influencing, or facilitating the award of a government contract, subcontract, procurement decision, or other improper business advantage.</p>"
      },
      {
        "id": "referral-p1-block-9",
        "type": "html",
        "html": "<p class=\"referral-content\">All referral payments shall be subject to the compliance requirements set forth in Section 13 of this Agreement.</p>"
      },
      {
        "id": "referral-p1-block-10",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>3. Referral Fee:</strong> TAPROOT shall pay the Agency a referral fee as mentioned in Appendix A for services performed by a candidate placed under this Agreement, provided that TAPROOT has received payment from the Client for such services. Referral fees shall apply only to candidates placed pursuant</p>"
      }
    ]
  },
  {
    "id": "referral-page-2",
    "part": "MSA",
    "blocks": [
      {
        "id": "referral-p2-block-1",
        "type": "html",
        "html": "<p class=\"referral-content\">to a duly executed Purchase Order issued under this Agreement. No referral fees shall be due or payable for services performed outside the scope of an executed Purchase Order or for hours for which TAPROOT has not received payment from the Client.</p>"
      },
      {
        "id": "referral-p2-block-2",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>4. Billing and Payment.</strong> Agency shall invoice TAPROOT based on approved hours. TAPROOT shall remit the payment once such payment has been received from the Client. TAPROOT shall not be liable to make any payment to Agency until such consultant hours are paid to TAPROOT by Client. If the Client refuses to pay for any services performed by the candidate, whether or not Client previously approved the billable hours, then Agency shall not be entitled to payment for those services or hours.</p>"
      },
      {
        "id": "referral-p2-block-3",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>5. Confidentiality Obligations.</strong> TAPROOT is required to maintain the confidentiality of information obtained from its Client. Agency agrees not to disclose to any third party any Confidential Information relating to TAPROOT, or other TAPROOT Agencies or employees. Confidential Information is information that is disclosed or obtained during the course of services being performed under this Agreement and includes, but is not limited to:</p>"
      },
      {
        "id": "referral-p2-block-4",
        "type": "html",
        "html": "<p class=\"referral-content\">a) Trade secrets, know-how, tools, methods, techniques, designs, computer source code, customer information, employee information, pricing information, financial information and business strategies.</p>"
      },
      {
        "id": "referral-p2-block-5",
        "type": "html",
        "html": "<p class=\"referral-content\">b) Any information designated as either proprietary, confidential or that contains some other type of security classification or restriction.</p>"
      },
      {
        "id": "referral-p2-block-6",
        "type": "html",
        "html": "<p class=\"referral-content\">c) Any information regarding the existence of, and details about any opening for which candidate may be proposed or interviewed or has learned about through such interviews, and the identification of the Client in regard to the opening. All parties agree that the disclosure or use of Confidential Information in breach of this section may give rise to irreparable harm to the injured party and acknowledge that remedies other than injunctive relief may not be adequate. Accordingly, each party has the right to seek equitable and injunctive relief to prevent the unauthorized disclosure or use of any of its Confidential Information, as well as to seek appropriate monetary damages. The party who obtains any such injunctive relief shall not be required to post any bond.</p>"
      },
      {
        "id": "referral-p2-block-7",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>6. Warranty Obligations.</strong> Agency warrants that its services and the services of its candidates will be provided utilizing reasonable care and skill in accordance with customary industry standards. If any service fails to comply with this warranty and the Agency is so notified in writing the Agency will promptly either correct such failure or, upon the request of TAPROOT, refund the amount paid for such deficient services. Agency warrants that it has taken all reasonable measures, in accordance with the highest industry standards, to verify that all candidate information and background information supplied to TAPROOT for TAPROOT’s evaluation of Agency’s candidates is true and accurate. Information provided from reference checks are answers to specific questions and are not intended to be an exhaustive check of all employment, education, certifications, and other background information.</p>"
      },
      {
        "id": "referral-p2-block-8",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>7. Non-Solicitation and Non-Competition.</strong></p>"
      },
      {
        "id": "referral-p2-block-9",
        "type": "html",
        "html": "<p class=\"referral-content\">a) Non-Solicitation: During the term of this Agreement and for a period of one (1) year after the termination or completion of services hereunder, Agency agrees for itself and its employees and sub-contractors, that it/they will not knowingly solicit for hire, hire, or advise or assist others with the opportunity to do the same, any employees of TAPROOT, its agents, its Client, or other TAPROOT</p>"
      }
    ]
  },
  {
    "id": "referral-page-3",
    "part": "MSA",
    "blocks": [
      {
        "id": "referral-p3-block-1",
        "type": "html",
        "html": "<p class=\"referral-content\">Agencies or employees about whom they received information, or to whom they were introduced as a result of any services performed pursuant to this Agreement. The parties agree that in the event of a dispute regarding such non-solicitation involving solicitation of the Client’s employees, the parties will defer to the choice of the Client for the venue for resolving such dispute. In all other such disputes, the parties agree that the Agency will pay a finder’s fee in the amount of $25,000 per violation to TAPROOT if Agency or its employees or sub-contractors are found to be in violation of the above restrictions. The parties hereto agree that the damages suffered by TAPROOT, in the event of a violation by Agency or its employees or sub-contractors are difficult to calculate. As a result, the parties hereto have agreed to such liquidated damages, and such liquidated damages are not intended to constitute a penalty. These liquidated damages will be in addition to any legal resources that TAPROOT may consider.</p>"
      },
      {
        "id": "referral-p3-block-2",
        "type": "html",
        "html": "<p class=\"referral-content\">The foregoing restrictions shall not apply if Agency / Employee responds to a general advertisement solicitation or posting board or otherwise applies for employment at TAPROOT or any TAPROOT affiliate.</p>"
      },
      {
        "id": "referral-p3-block-3",
        "type": "html",
        "html": "<p class=\"referral-content\">b) Non-Competition: Agency agrees for itself and its employees and sub-contractors, that for a restricted period of one (1) year after the termination or completion of services hereunder, neither Agency nor its employees or sub-contractors, will knowingly provide or attempt to provide, or advise or assist others of the opportunity to provide, any services to Client, including Client's affiliates that would be in direct competition with services regularly provided by TAPROOT.</p>"
      },
      {
        "id": "referral-p3-block-4",
        "type": "html",
        "html": "<p class=\"referral-content\">The parties agree that a breach of these sections may give rise to irreparable harm to the injured party and acknowledge that remedies other than injunctive relief may not be adequate. Accordingly, each party has the right to seek equitable and injunctive relief, as well as to seek appropriate monetary damages. The party who obtains any such injunctive relief shall not be required to post any bond.</p>"
      },
      {
        "id": "referral-p3-block-5",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>8. Laws.</strong> This Agreement shall be governed by the laws of the State of Texas and any lawsuits pertaining to this Agreement, or to the services provided, shall be brought in the federal or state courts in the State of Texas, regardless of where the Client services are provided. Agency consents to the exercise of personal jurisdiction over it by such courts.</p>"
      },
      {
        "id": "referral-p3-block-6",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>9. Indemnification and Attorneys’ Fees.</strong> Agency agrees to indemnify and hold harmless TAPROOT, and its officers, directors, agents, owners, and employees, for any and all losses, costs, expenses, claims, causes of action and other liabilities incurred, including reasonable attorney's fees and amounts paid in settlement, relating to any breach of Agency’s obligations set forth herein or any third-party claim made against TAPROOT arising from any breach by Agency of its obligations hereunder. In the event Agency breaches this Agreement, Agency shall also be liable to reimburse TAPROOT for all reasonable expenses incurred by TAPROOT in connection with enforcing its rights hereunder, including, and without limitation, reasonable attorneys’ fees and litigation expenses.</p>"
      },
      {
        "id": "referral-p3-block-7",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>10. Termination.</strong> Notwithstanding any other provision of this Agreement, TAPROOT may immediately suspend or terminate this Agreement or any Purchase Order, without any advance notice period, in the event of a material breach of Section 13.</p>"
      }
    ]
  },
  {
    "id": "referral-page-4",
    "part": "MSA",
    "blocks": [
      {
        "id": "referral-p4-block-1",
        "type": "html",
        "html": "<p class=\"referral-content\">TAPROOT may suspend affected referral payments pending investigation of any reasonably suspected violation and may withhold or recover payments determined to be prohibited or improperly obtained.</p>"
      },
      {
        "id": "referral-p4-block-2",
        "type": "html",
        "html": "<p class=\"referral-content\">Any payment obligations following termination shall remain subject to the compliance requirements of Section 13.</p>"
      },
      {
        "id": "referral-p4-block-3",
        "type": "html",
        "html": "<p class=\"referral-content\">The provisions of Sections 2, 3, 4, 5, 6, 7, 9, and 13 shall survive termination of this Agreement to the extent applicable.</p>"
      },
      {
        "id": "referral-p4-block-4",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>11. This Agreement supersedes any previous agreements or understandings and constitutes the entire agreement between the parties hereto; previously executed Purchase Orders are still valid, to the extent that unused time and funds remain available.</strong></p>"
      },
      {
        "id": "referral-p4-block-5",
        "type": "html",
        "html": "<p class=\"referral-content\"><strong>12. Conflict with Law.</strong> Nothing contained in this Agreement shall be construed as requiring the commission of any act contrary to law. Whenever there is any conflict between any provision of this Agreement and any statute, law, ordinance or regulation contrary to which the parties have no legal right to contract, the latter shall prevail. In such event, the provision of this Agreement thus effected shall be modified and limited only to the extent necessary to conform to the applicable requirement of law. In the event that any part, article, section, subsection, paragraph, clause or phrase of this Agreement shall be held to be indefinite, invalid or otherwise unenforceable, the entire Agreement shall not fail on account thereof, and the balance of the Agreement shall continue in full force and effect.</p>"
      },
      {
        "id": "referral-p4-block-6",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">13. Conflict of Interest (COI), Government Ethics and Anti-Bribery Compliance</p>"
      },
      {
        "id": "referral-p4-block-7",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">a. Conflict of Interest</p>"
      },
      {
        "id": "referral-p4-block-8",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency represents and warrants that entering and performing obligations under this Agreement does not create any actual, potential, or apparent conflict of interest or violate any existing employment, contractual, fiduciary, legal, or ethical obligations.</p>"
      },
      {
        "id": "referral-p4-block-9",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">b. Government Employment and Relationships</p>"
      },
      {
        "id": "referral-p4-block-10",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall disclose in writing to TAPROOT any current or former employment, affiliation, financial interest, family relationship, or close personal or professional relationship with any federal, state, or local government employee, official, agency representative, or contractor that could influence or reasonably be perceived to influence any referral, hiring, procurement, contract award, or business decision involving the Company. The Agency shall not use any such relationship, position, authority, or influence to obtain an unfair or improper advantage for the Company or any other party.</p>"
      },
      {
        "id": "referral-p4-block-11",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">c. Anti-Bribery and Anti-Kickback</p>"
      },
      {
        "id": "referral-p4-block-12",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall not, directly or indirectly, offer, promise, authorize, solicit, provide, or accept any bribe, kickback, improper commission, gift, gratuity, payment, favor, or anything of value intended to improperly influence any government official, employee, client, contractor, or other decision-maker.</p>"
      },
      {
        "id": "referral-p4-block-13",
        "type": "html",
        "html": "<p class=\"referral-content\">No portion of the referral compensation payable under this Agreement shall be directly or indirectly shared with, transferred to, or used for the benefit of any government official or employee in connection with the referral, including through family members, associates, intermediaries, or third parties.</p>"
      },
      {
        "id": "referral-p4-block-14",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">d. Government Procurement, Ethics and Statutory Compliance</p>"
      },
      {
        "id": "referral-p4-block-15",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall comply with all applicable federal, state, and local laws, regulations, government ethics requirements, procurement integrity rules, anti-bribery and anti-kickback provisions, and</p>"
      }
    ]
  },
  {
    "id": "referral-page-5",
    "part": "MSA",
    "blocks": [
      {
        "id": "referral-p5-block-1",
        "type": "html",
        "html": "<p class=\"referral-content\">applicable restrictions on contingent fees and post-government employment, including, but not limited to:</p>"
      },
      {
        "id": "referral-p5-block-2",
        "type": "html",
        "html": "<p class=\"referral-content\">• Texas Penal Code Chapter 36 – Bribery and Corrupt Influence: Prohibiting bribery, improper influence, unlawful gifts, and other prohibited benefits involving public servants.</p>"
      },
      {
        "id": "referral-p5-block-3",
        "type": "html",
        "html": "<p class=\"referral-content\">• Texas Government Code Chapter 572 – Personal Financial Disclosure, Standards of Conduct, and Conflict of Interest: Establishing applicable government ethics requirements, financial disclosure obligations, standards of conduct, and restrictions concerning conflicts of interest involving Texas state officers and employees.</p>"
      },
      {
        "id": "referral-p5-block-4",
        "type": "html",
        "html": "<p class=\"referral-content\">• All other applicable federal, state, and local government ethics, anti-corruption, anti-kickback, conflict-of-interest, and procurement integrity laws and regulations, as amended from time to time.</p>"
      },
      {
        "id": "referral-p5-block-5",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall not engage in any activity that would cause the Company, its employees, representatives, clients, or government officials to violate any such laws or regulations.</p>"
      },
      {
        "id": "referral-p5-block-6",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall not obtain, use, or disclose confidential, non-public, procurement-sensitive, or source-selection information in connection with any referral or business opportunity involving the Company.</p>"
      },
      {
        "id": "referral-p5-block-7",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">e. Legitimate Referral Compensation</p>"
      },
      {
        "id": "referral-p5-block-8",
        "type": "html",
        "html": "<p class=\"referral-content\">Referral compensation under this Agreement is solely for legitimate referral services permitted by applicable laws, regulations, and contractual obligations. Such compensation shall not constitute payment for access to government officials, improper influence, preferential treatment, procurement decisions, or the award of a government contract.</p>"
      },
      {
        "id": "referral-p5-block-9",
        "type": "html",
        "html": "<p class=\"referral-content\">No referral compensation shall be payable where such payment is prohibited by applicable law, regulation, government contract, agency ethics requirements, or client policy.</p>"
      },
      {
        "id": "referral-p5-block-10",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">e. Government Employee Ownership and Financial Interests</p>"
      },
      {
        "id": "referral-p5-block-11",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall disclose in writing to TAPROOT, prior to execution of this Agreement and upon any subsequent change, any known direct or indirect ownership, beneficial ownership, financial interest, employment, management participation, or compensation arrangement involving a current or former federal, state, or local government official or employee, or their immediate family members, that relates to or may create a conflict of interest in connection with this Agreement.</p>"
      },
      {
        "id": "referral-p5-block-12",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall not knowingly permit any government official or employee to receive any prohibited direct or indirect financial benefit arising from this Agreement, including through ownership interests, profit distributions, commissions, referral fees, family members, or third-party arrangements.</p>"
      },
      {
        "id": "referral-p5-block-13",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall not proceed with any affected referral without prior written approval from TAPROOT and any government ethics or contracting authority whose approval is legally required.</p>"
      },
      {
        "id": "referral-p5-block-14",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">f. Candidate Conflict of Interest</p>"
      },
      {
        "id": "referral-p5-block-15",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall exercise reasonable due diligence to identify and disclose any actual, potential, or apparent conflict of interest involving a referred candidate.</p>"
      },
      {
        "id": "referral-p5-block-16",
        "type": "html",
        "html": "<p class=\"referral-content\">Such disclosure shall include, where relevant, current or former government employment, participation in procurement or contract administration activities, financial interests, family or personal relationships with government or Client personnel, access to non-public information, and applicable post-government employment restrictions.</p>"
      },
      {
        "id": "referral-p5-block-17",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall obtain appropriate disclosures from referred candidates and promptly notify TAPROOT of any identified conflict of interest prior to placement or commencement of services.</p>"
      }
    ]
  },
  {
    "id": "referral-page-6",
    "part": "MSA",
    "blocks": [
      {
        "id": "referral-p6-block-1",
        "type": "html",
        "html": "<p class=\"referral-content\">TAPROOT reserves the right to reject, suspend, or discontinue any referral or placement where a conflict of interest exists or cannot be satisfactorily resolved.</p>"
      },
      {
        "id": "referral-p6-block-2",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">g. Records, Audit and Verification Rights</p>"
      },
      {
        "id": "referral-p6-block-3",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall maintain complete and accurate records relating to referral activities, compensation, payments, compliance certifications, and conflict-of-interest disclosures under this Agreement.</p>"
      },
      {
        "id": "referral-p6-block-4",
        "type": "html",
        "html": "<p class=\"referral-content\">Such records shall be retained for a minimum period of six (6) years following final payment under this Agreement or for such longer period as required by applicable law, regulation, or government contract.</p>"
      },
      {
        "id": "referral-p6-block-5",
        "type": "html",
        "html": "<p class=\"referral-content\">Upon reasonable notice, or promptly in the event of suspected misconduct, TAPROOT or its authorized representatives shall have the right to review and audit relevant records to verify compliance with this Agreement, subject to applicable confidentiality, privacy, and legal requirements.</p>"
      },
      {
        "id": "referral-p6-block-6",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall provide reasonable cooperation and access to relevant documentation necessary to verify such compliance.</p>"
      },
      {
        "id": "referral-p6-block-7",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">h. Reporting and Cooperation with Investigations</p>"
      },
      {
        "id": "referral-p6-block-8",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall notify TAPROOT in writing without undue delay, and no later than two (2) business days after becoming aware of any suspected or actual violation of the conflict-of-interest, government ethics, anti-bribery, or anti-kickback provisions of this Agreement.</p>"
      },
      {
        "id": "referral-p6-block-9",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall preserve relevant records and reasonably cooperate with any internal review, audit, investigation, or inquiry conducted by TAPROOT, its Clients, government agencies, or regulatory authorities.</p>"
      },
      {
        "id": "referral-p6-block-10",
        "type": "html",
        "html": "<p class=\"referral-content\">Nothing in this Agreement shall prohibit or restrict any legally protected disclosure, mandatory reporting obligation, or lawful communication with government or regulatory authorities.</p>"
      },
      {
        "id": "referral-p6-block-11",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">i. Government Contract Requirements and Flow-Down Obligations</p>"
      },
      {
        "id": "referral-p6-block-12",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency acknowledges that TAPROOT provides services under federal, state, and local government contracts and subcontracts.</p>"
      },
      {
        "id": "referral-p6-block-13",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall comply with all applicable government contracting requirements, Client-specific ethics policies, conflict-of-interest restrictions, procurement integrity requirements, and mandatory contractual flow-down provisions applicable to its services and communicated by TAPROOT.</p>"
      },
      {
        "id": "referral-p6-block-14",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall not take any action or engage in any activity that would cause TAPROOT to violate its obligations under any applicable government contract, subcontract, Purchase Order, or Client agreement.</p>"
      },
      {
        "id": "referral-p6-block-15",
        "type": "html",
        "html": "<p class=\"referral-content\">TAPROOT reserves the right to suspend or discontinue any referral, placement, or payment where necessary to comply with applicable government or Client requirements.</p>"
      },
      {
        "id": "referral-p6-block-16",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">j. Continuing Disclosure Obligation</p>"
      },
      {
        "id": "referral-p6-block-17",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall promptly notify the Company in writing of any actual, potential, or apparent conflict of interest, government employment or relationship relevant to this Agreement, suspected misconduct, or change in circumstances that may affect compliance with this section.</p>"
      },
      {
        "id": "referral-p6-block-18",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall refrain from proceeding with any affected referral until the Company has reviewed the disclosure and provided written authorization, where legally permissible. Such authorization shall not waive or override any applicable statutory, regulatory, or ethical obligation.</p>"
      },
      {
        "id": "referral-p6-block-19",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">k. Violation and Termination</p>"
      }
    ]
  },
  {
    "id": "referral-page-7",
    "part": "MSA",
    "blocks": [
      {
        "id": "referral-p7-block-1",
        "type": "html",
        "html": "<p class=\"referral-content\">Any violation of this section, including failure to disclose a material conflict of interest or providing false or misleading information, shall constitute a material breach of this Agreement.</p>"
      },
      {
        "id": "referral-p7-block-2",
        "type": "html",
        "html": "<p class=\"referral-content\">TAPROOT reserves the right to suspend referral activities, withhold disputed or prohibited referral payments, terminate this Agreement immediately, recover payments made in violation of this section, and pursue other remedies available under applicable law.</p>"
      },
      {
        "id": "referral-p7-block-3",
        "type": "html",
        "html": "<p class=\"referral-content\">TAPROOT may also report suspected violations to the appropriate government authorities or clients as required or permitted by law.</p>"
      },
      {
        "id": "referral-p7-block-4",
        "type": "html",
        "html": "<p class=\"clause-heading referral-content\">l. Survival</p>"
      },
      {
        "id": "referral-p7-block-5",
        "type": "html",
        "html": "<p class=\"referral-content\">The obligations under this section shall survive the expiration or termination of this Agreement to the extent applicable.</p>"
      },
      {
        "id": "referral-p7-block-6",
        "type": "html",
        "html": "<p class=\"referral-content\">m. The Agency shall ensure that its direct and indirect owners, beneficial owners, directors, officers, employees, agents, representatives, affiliates, subcontractors, and intermediaries involved in activities under this Agreement comply with all conflict-of-interest, government ethics, anti-bribery, anti-kickback, and disclosure obligations set forth herein.</p>"
      },
      {
        "id": "referral-p7-block-7",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency shall be responsible for the acts and omissions of such individuals and entities acting on its behalf in connection with this Agreement. The Agency shall not engage or utilize any third party to circumvent the requirements or restrictions established herein.</p>"
      },
      {
        "id": "referral-p7-block-8",
        "type": "html",
        "html": "<p class=\"referral-content\">IN WITNESS THEREOF, the parties have executed this Agreement as of the Effective Date. Each party warrants that they have the full corporate power and authority to execute and deliver this Agreement and to perform their obligations hereunder, and that the person whose signature appears below is duly authorized to sign this Agreement on behalf of the party that they represent.</p>"
      },
      {
        "id": "referral-p7-block-9",
        "type": "html",
        "html": "<div class=\"signature-grid referral-content\"><div class=\"signer\"><strong>Taproot Solutions Inc (“TAPROOT”)</strong><div class=\"referral-signature-line\">By: <span class=\"referral-signature-box\" data-signature-field=\"msa.taproot.signature\"></span></div><div class=\"referral-audit-box\" data-signature-field=\"msa.taproot.audit\"></div><div data-signature-guard=\"msa.taproot.meta\"><p>Name: Purnima Govada</p><p>Title: Director</p><p>Date: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"TAPROOT_SIGNING_DATE\">Signing date (optional)</span></p></div></div><div class=\"signer\"><strong><span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"VENDOR_NAME\">Vendor name</span> (“Agency”)</strong><div class=\"referral-signature-line\">By: <span class=\"referral-signature-box\" data-signature-field=\"msa.vendor.signature\"></span></div><div class=\"referral-audit-box\" data-signature-field=\"msa.vendor.audit\"></div><div data-signature-guard=\"msa.vendor.meta\"><p>Name: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"AUTHORIZED_SIGNATURE_NAME\">Authorized person</span></p><p>Title: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"AUTHORIZED_PERSON_TITLE\">Title</span></p><p>Date: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"AGENCY_SIGNING_DATE\">Signing date (optional)</span></p></div></div></div>"
      }
    ]
  },
  {
    "id": "referral-page-8",
    "part": "WO",
    "blocks": [
      {
        "id": "referral-p8-block-1",
        "type": "html",
        "html": "<h1 class=\"doc-main-title referral-content\">Appendix A: Purchase Order</h1>"
      },
      {
        "id": "referral-p8-block-2",
        "type": "html",
        "html": "<p class=\"po-detail referral-content\">Agency Agreement Dated : <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"AGREEMENT_DATE\">Agreement date</span></p>"
      },
      {
        "id": "referral-p8-block-3",
        "type": "html",
        "html": "<p class=\"po-detail referral-content\">Client: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"CLIENT_NAME\">Client name</span></p>"
      },
      {
        "id": "referral-p8-block-4",
        "type": "html",
        "html": "<p class=\"po-detail referral-content\">Location: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"CLIENT_LOCATION\">Client location</span></p>"
      },
      {
        "id": "referral-p8-block-5",
        "type": "html",
        "html": "<p class=\"po-detail referral-content\">Candidate: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"CANDIDATE_NAME\">Candidate name</span></p>"
      },
      {
        "id": "referral-p8-block-6",
        "type": "html",
        "html": "<p class=\"po-detail referral-content\">Role: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"JOB_TITLE_NAME\">Candidate role</span></p>"
      },
      {
        "id": "referral-p8-block-7",
        "type": "html",
        "html": "<p class=\"po-detail referral-content\">Referral Fee: $<span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"RATE\">Referral fee</span> <span class=\"dynamic-field-chip\" data-field-token=\"PER_HOUR\" contenteditable=\"false\">Rate Unit</span></p>"
      },
      {
        "id": "referral-p8-block-8",
        "type": "html",
        "html": "<p class=\"po-detail referral-content\">Tentative Start Date: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"TENTATIVE_START_DATE\">Start date</span></p>"
      },
      {
        "id": "referral-p8-block-9",
        "type": "html",
        "html": "<p class=\"referral-content\">Terms of Payment: Net-<span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"NET\">30</span> after receiving the invoice. TAPROOT will release the payment based on the receipt of such payment from the Client</p>"
      },
      {
        "id": "referral-p8-block-10",
        "type": "html",
        "html": "<p class=\"referral-content\">By executing this Purchase Order, the Agency certifies that it has conducted reasonable due diligence regarding the referred candidate and has disclosed to TAPROOT all known actual, potential, or apparent conflicts of interest, government employment relationships, financial interests, and other circumstances relevant to this placement.</p>"
      },
      {
        "id": "referral-p8-block-11",
        "type": "html",
        "html": "<p class=\"referral-content\">The Agency further certifies that the referral and associated compensation comply with all terms and conditions of the Agency Referral Agreement, which shall prevail over any inconsistent provision of this Purchase Order.</p>"
      },
      {
        "id": "referral-p8-block-12",
        "type": "html",
        "html": "<div class=\"signature-grid referral-content\"><div class=\"signer\"><strong>Taproot Solutions Inc (“TAPROOT”)</strong><div class=\"referral-signature-line\">By: <span class=\"referral-signature-box\" data-signature-field=\"wo.taproot.signature\"></span></div><div class=\"referral-audit-box\" data-signature-field=\"wo.taproot.audit\"></div><p data-signature-guard=\"wo.taproot.name\">Name: Purnima Govada</p><p data-signature-guard=\"wo.taproot.title\">Title: Director</p><p data-signature-guard=\"wo.taproot.date\">Date: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"TAPROOT_SIGNING_DATE\">Signing date (optional)</span></p></div><div class=\"signer\"><strong><span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"VENDOR_NAME\">Vendor name</span> (“Agency”)</strong><div class=\"referral-signature-line\">By: <span class=\"referral-signature-box\" data-signature-field=\"wo.vendor.signature\"></span></div><div class=\"referral-audit-box\" data-signature-field=\"wo.vendor.audit\"></div><p data-signature-guard=\"wo.vendor.name\">Name: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"AUTHORIZED_SIGNATURE_NAME\">Authorized person</span></p><p data-signature-guard=\"wo.vendor.title\">Title: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"AUTHORIZED_PERSON_TITLE\">Title</span></p><p data-signature-guard=\"wo.vendor.date\">Date: <span class=\"dynamic-field-chip\" contenteditable=\"false\" data-field-token=\"AGENCY_SIGNING_DATE\">Signing date (optional)</span></p></div></div>"
      }
    ]
  }
];