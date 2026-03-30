import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(req: NextRequest) {
  try {
    const { situation, letterType, senderName, recipientName, jurisdiction } = await req.json();

    if (!situation) {
      return NextResponse.json({ error: 'Situation description is required' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY is not configured' }, { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com/v1',
    });

    let toneAndFormat = '';
    switch (letterType) {
      case 'Demand Letter':
        toneAndFormat = 'FORMAT: Formal demand letter. Include: date, sender address, recipient address, RE line, factual background, legal basis for demand, specific demands (with deadlines), consequences of non-compliance, signature block. TONE: Firm, professional, authoritative. Do NOT use threatening language — state consequences matter-of-factly. Reference applicable law where relevant.';
        break;
      case 'Cease & Desist':
        toneAndFormat = 'FORMAT: Cease and Desist / Stop and Desist letter. Include: identification of recipient, specific description of the conduct being engaged in that must cease, legal basis (copyright, trademark, defamation, etc.), demand to cease and desist immediately, warning of legal action if non-compliant, signature block. TONE: Stern but professional. Clearly state this is a formal legal notice.';
        break;
      case 'NDA Follow-Up':
        toneAndFormat = 'FORMAT: Follow-up letter regarding an NDA (Non-Disclosure Agreement). Include: reference to the existing NDA, description of suspected breach or concern, request for confirmation of continued compliance, any specific protective measures requested, deadline for response. TONE: Professional, concerned, cooperative but firm.';
        break;
      case 'Breach of Contract Notice':
        toneAndFormat = 'FORMAT: Notice of Breach of Contract. Include: reference to the contract (date, parties), description of the specific breach, notification that recipient is in breach, demand to cure the breach within a specified timeframe, notice of right to terminate or seek remedies if uncured, signature block. TONE: Formal, matter-of-fact, legally precise.';
        break;
      case 'Settlement Proposal':
        toneAndFormat = 'FORMAT: Settlement Proposal letter. Include: reference to the dispute, acknowledgment of both sides positions, summary of the dispute, proposed settlement terms (specific and concrete), deadline for acceptance, statement that this is a compromise offer, confidentiality note, signature block. TONE: Professional, conciliatory but businesslike.';
        break;
      case 'Employment Termination Letter':
        toneAndFormat = 'FORMAT: Employment termination letter. Include: employee name and position, date of employment, effective termination date, reason for termination (general — avoid specifics that create liability), final paycheck information, benefits continuation, return of company property, reminders of post-termination obligations (NDAs, non-competes), contact for questions. TONE: Formal, neutral, compassionate where appropriate.';
        break;
      case 'Debt Collection Letter':
        toneAndFormat = 'FORMAT: Debt collection letter. Include: creditor name, debtor name, amount owed, basis of debt, payment demand with deadline, consequences of non-payment, statement about seeking legal remedies, offer to discuss payment options. TONE: Firm but professional. Follow FDCPA guidelines if in the US — include required disclosures.';
        break;
      case 'DMCA Takedown Notice':
        toneAndFormat = 'FORMAT: DMCA Takedown Notice (Digital Millennium Copyright Act). Include: identification of copyrighted work infringed, identification of infringing material (URL, description), good faith statement, contact information of copyright owner or agent, statement under penalty of perjury that the information is accurate, electronic signature. TONE: Formal, legally precise, include all required elements per 17 U.S.C. § 512(c).';
        break;
      case 'Custom Legal Letter':
        toneAndFormat = 'FORMAT: Custom professional legal letter. Include: formal letterhead block (sender/recipient addresses, date), RE line, factual background, legal analysis or position, requested action or response, deadline, consequences, signature block. TONE: Professional and appropriate to the legal context described. Adapt fully to the specific situation.';
        break;
    }

    const prompt = `You are an expert legal correspondent and attorney. Generate a professional legal letter for the following situation.

SITUATION: ${situation}
LETTER TYPE: ${letterType}
SENDER: ${senderName || 'Your Name / Your Company'}
RECIPIENT: ${recipientName || 'Recipient Name / Company'}
JURISDICTION: ${jurisdiction || 'General / Not specified'}

${toneAndFormat}

Write the letter in standard legal correspondence format. Use formal salutation ("Dear [Name]" or "To Whom It May Concern" if recipient is unknown). Include a formal closing ("Sincerely," or "Respectfully submitted,").

IMPORTANT LEGAL DISCLAIMER to add at the end of the letter (outside the letter body):
---
DISCLAIMER: This letter was generated by an AI tool for informational purposes only. It does not constitute legal advice and does not create an attorney-client relationship. Before sending any legal correspondence, please consult with a qualified attorney licensed in the relevant jurisdiction to review the letter and advise on your specific situation.
---

Output only the letter content and disclaimer.`;

    const completion = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: 'You are an expert legal correspondent and attorney. Generate professional, accurate legal letters. Always include the legal disclaimer. Never draft letters that could constitute unauthorized practice of law in a way that harms the recipient. Use proper legal letter formatting.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 2500,
    });

    const output = completion.choices[0]?.message?.content || 'No output generated.';

    return NextResponse.json({ output });
  } catch (err: unknown) {
    console.error('Legal letter generation error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
