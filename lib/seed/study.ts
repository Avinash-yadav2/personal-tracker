import type { Subject, Unit, Question } from '../types.ts';

type U = [string, string, number?];
const units = (code: string, list: U[]): Unit[] => list.map(([title, topics, minutes = 75], i) => ({ id: `${code}-u${i + 1}`, title, topics, minutes, status: 0 }));
const qs = (code: string, list: string[]): Question[] => list.map((text, i) => ({ id: `${code}-q${i + 1}`, text, ready: false }));
const base = { sem: 1, examTime: '09:30', internal: null, target: 70, result: null, notes: '' };

/* Codes, units, marks and credits: AKTU MCA first-year evaluation scheme and syllabus.
   Exam dates: AKTU revised tentative odd-semester schedule, letter 3544, 24 Dec 2026.
   Practice questions are written around the topics asked in recent AKTU papers. */
export const SUBJECTS: Subject[] = [
  { ...base, id: 'bmc101', code: 'BMC101', name: 'Fundamentals of Computers & Emerging Technologies', credits: 3, examDate: '2027-01-11', weight: 2, color: 0, lab: false,
    units: units('bmc101', [
      ['Computer basics and problem solving', 'Hardware, software, input and output devices, CPU and memory, languages and translators, algorithms, flowcharts, pseudo-code', 60],
      ['Operating systems and networks', 'Functions and types of operating system, LAN, MAN and WAN, data communication, topologies', 60],
      ['Internet and IoT', 'Internet architecture, services such as FTP, Telnet and email, search engines, browsers, IoT components and sensors', 60],
      ['Blockchain and cloud', 'Blockchain features, limits and uses, cryptocurrency, cloud nature and benefits, AWS, Google, Microsoft and IBM services', 60],
      ['Emerging technologies', 'AR and VR, grid and green computing, big data analytics, quantum computing, brain-computer interface', 60],
    ]),
    questions: qs('bmc101', ['Explain the units of a computer with a block diagram', 'What is pseudo-code? Give its features and limits', 'Types of operating system with one example each', 'Compare LAN, MAN and WAN in a table', 'Draw and compare the network topologies', 'Explain the architecture of the internet', 'What is IoT? Explain its components', 'Blockchain: features, limits and applications', 'Cloud computing: nature, benefits and providers', 'Compare grid computing and green computing', 'Big data analytics and where it is used', 'Brain-computer interface and its applications']),
    strategy: 'A theory paper where neat structure wins marks. For every 7-mark answer write a definition, one diagram or table, five points and one example.',
    books: 'Rajaraman, Fundamentals of Computers. Goel, Computer Fundamentals.' },
  { ...base, id: 'bmc104', code: 'BMC104', name: 'Discrete Mathematics', credits: 3, examDate: '2027-01-13', weight: 5, color: 1, lab: false,
    units: units('bmc104', [
      ['Sets, relations and functions', 'Set operations, Venn diagrams, multisets, equivalence relations, one-to-one and onto functions, inverse', 90],
      ['Posets, lattices and Boolean algebra', 'Hasse diagrams, maximal and minimal elements, lattices, DNF and CNF, Karnaugh maps, logic gates', 100],
      ['Logic', 'Truth tables, tautology, equivalence, rules of inference, validity of arguments, quantifiers', 90],
      ['Algebraic structures', 'Semigroup, monoid, group, abelian group, subgroup, cosets, Lagrange theorem, homomorphism, rings and fields', 100],
      ['Induction, recurrence and counting', 'Mathematical induction, recurrence relations, generating functions, permutations, pigeonhole principle, Polya theorem', 100],
    ]),
    questions: qs('bmc104', ['Prove that a given relation is an equivalence relation', 'Check whether a function is one-to-one and onto', 'Draw a Hasse diagram and mark maximal, minimal, greatest and least elements', 'Convert a Boolean expression to DNF and CNF', 'Minimise with a K-map and draw the gate circuit', 'Tautology, contradiction or contingency by truth table', 'Test the validity of an argument', 'Translate English statements using quantifiers and negate them', 'Prove that a set with a given operation is an abelian group', 'State and prove Lagrange theorem', 'Show that a mapping is an isomorphism', 'Prove a statement by mathematical induction', 'Solve a second-order linear recurrence', 'Find the generating function of a sequence', 'Apply the pigeonhole principle']),
    strategy: 'Solve on paper, never just read. The question types repeat closely, so doing each type three times is worth more than covering every theorem.',
    books: 'Rosen, Discrete Mathematics and Its Applications. Lipschutz and Lipson, Discrete Mathematics.' },
  { ...base, id: 'bmc105', code: 'BMC105', name: 'Computer Organization & Architecture', credits: 4, examDate: '2027-01-16', weight: 5, color: 2, lab: false,
    units: units('bmc105', [
      ['Structure, buses and addressing', 'Functional units, buses and arbitration, register transfer, general register and stack organisation, instruction formats, addressing modes', 90],
      ['Arithmetic', 'Carry look-ahead adder, Booth multiplication, array multiplier, division, floating point, IEEE 754', 100],
      ['Control unit and pipelining', 'Instruction cycle, micro-operations, hardwired and microprogrammed control, microprogram sequencing, RISC, pipelining and hazards, Flynn classification', 100],
      ['Memory', 'Memory hierarchy, RAM and ROM, 2D and 2½D organisation, cache mapping, auxiliary memory, virtual memory, page faults', 100],
      ['Input and output', 'Peripherals, interrupts, programmed I/O, interrupt-driven I/O, DMA and cycle stealing, I/O channels, serial communication', 75],
    ]),
    questions: qs('bmc105', ['Explain addressing modes with examples', 'Design of a multi-bus CPU and a register transfer', 'Multiply signed numbers using Booth algorithm', 'Draw and explain a 4-bit carry look-ahead adder', 'Convert a decimal number to IEEE 754 single precision', 'Instruction cycle with micro-operations', 'Hardwired versus microprogrammed control', 'Five-stage pipeline and its hazards', 'Flynn classification with diagrams', 'Cache mapping: find tag, index and offset bits', 'Virtual memory, page fault and thrashing', '2D and 2½D memory organisation', 'DMA with cycle stealing', 'Interrupt types and nested interrupts']),
    strategy: 'Numericals are the safest marks: Booth, IEEE 754 and cache mapping. Practise each until you can finish one in 12 minutes, then learn the diagrams.',
    books: 'Mano, Computer System Architecture. Hamacher, Computer Organization.' },
  { ...base, id: 'bmc103', code: 'BMC103', name: 'Principles of Management & Communication', credits: 3, examDate: '2027-01-19', weight: 2, color: 3, lab: false,
    units: units('bmc103', [
      ['Management and its thinkers', 'Meaning and process of management, Taylor, Fayol, Hawthorne studies, roles and qualities of a manager', 60],
      ['Planning and organising', 'Planning steps, decision making, organisational design, centralisation, decentralisation, delegation', 60],
      ['Leading and controlling', 'Motivation theories, Maslow, leadership styles, directing, control techniques', 60],
      ['Communication', 'Process, levels, flow, barriers, non-verbal communication, technology-enabled communication', 50],
      ['Business writing and speaking', 'Letters, reports, technical proposals, presentations, group discussion, interviews', 60],
    ]),
    questions: qs('bmc103', ['Fayol: fourteen principles with examples', 'Taylor: scientific management', 'Roles of a manager', 'Steps in planning', 'Centralisation versus decentralisation', 'Maslow hierarchy of needs with diagram', 'Leadership styles compared', 'Techniques of control', 'Communication process and barriers', 'Technology-enabled communication', 'Write a business letter in correct format', 'Structure of a technical proposal']),
    strategy: 'Learn frameworks as lists and attach an example from your own job to each one. Examples make your answer stand out.',
    books: 'Tripathi and Reddy, Principles of Management. Raman and Sharma, Technical Communication.' },
  { ...base, id: 'bmc102', code: 'BMC102', name: 'Problem Solving using C', credits: 4, examDate: '2027-01-21', weight: 4, color: 4, lab: false,
    units: units('bmc102', [
      ['Problem solving and C basics', 'Structured programming, algorithms, flowcharts, keywords, identifiers, constants, data types, operators, input and output', 60],
      ['Control flow and functions', 'if, switch, loops, functions, parameter passing, recursion', 90],
      ['Arrays, pointers and strings', '1D and 2D arrays, matrix programs, pointers, pointer to pointer, string functions', 100],
      ['Structures and storage classes', 'Structures, pointer to structure, arrow operator, unions, enumerations, storage classes', 75],
      ['Dynamic memory, files and graphics', 'malloc, calloc, realloc, free, text and binary files, append mode, basic graphics', 80],
    ]),
    questions: qs('bmc102', ['Leap year: algorithm and flowchart', 'Armstrong number program', 'Vowel check using switch', 'GCD using recursion', 'Call by value versus call by reference', 'Multiply two 3 × 3 matrices', 'Pointer to pointer with an example', 'Largest or smallest in an array using pointers', 'Structure versus union', 'Program with an array of structures or a pointer to structure', 'Storage classes with scope and lifetime', 'malloc, calloc, realloc and free', 'Append text to an existing file', 'Text file versus binary file']),
    strategy: 'You already write code, so this is your scoring paper. Write programs by hand on paper, with a sample output under each one.',
    books: 'Kanetkar, Let Us C. Schaum’s Programming with C.' },
  { ...base, id: 'bmc106', code: 'BMC106', name: 'Cyber Security', credits: 0, examDate: '2027-01-23', weight: 1, target: 50, color: 5, lab: false,
    units: units('bmc106', [
      ['Information systems and security', 'Types and development of information systems, CIA triad, need for security, threats, risk analysis', 45],
      ['Application and network security', 'Database, email and internet security, backups and disposal, firewall, VPN, intrusion detection, access control, malware, denial of service', 45],
      ['E-commerce and secure systems', 'E-commerce threats, electronic payments, digital signature, cryptography, secure development, governance, physical security', 45],
      ['Security policies', 'Why policies are needed, review process, WWW, email and corporate policies', 40],
      ['Standards and cyber law', 'ISO standards, IT Act 2000, cyber crimes, copyright, patents, IPR, software licensing', 45],
    ]),
    questions: qs('bmc106', ['CIA triad with examples', 'Types of information system', 'Firewall and how it protects a network', 'Threats in electronic payment', 'Digital signature: how it works', 'Virus, worm and Trojan compared', 'Why does an organisation need security policies?', 'IT Act 2000: main provisions', 'Copyright, patent and IPR', 'Access control and its types']),
    strategy: 'Zero credits, but you still have to qualify. Two focused evenings are enough. Do not let it take time from Discrete Maths or COA.',
    books: 'Goyal and Garg, Cyber Security. Whitman and Mattord, Principles of Information Security.' },
  ...([['bmc151', 'BMC151', 'C Programming Lab'], ['bmc152', 'BMC152', 'Computer Organization Lab'], ['bmc153', 'BMC153', 'Professional Communication Lab']] as const).map(([id, code, name], i) => ({
    ...base, id, code, name, credits: 2, examDate: '', weight: 1, target: 80, color: 6 + i, lab: true,
    units: units(id, i === 0 ? [['Programs in the file', 'Conditionals, switch, loops, functions, recursion, arrays, strings, structures, unions, files', 60]] : i === 1 ? [['Experiments in the file', 'Adders, code conversion, decoder, multiplexers, flip-flops, 8-bit I/O, ALU, control unit', 60]] : [['Activities', 'Group discussion, grammar, interview, seminar talk, presentation, listening and reading', 45]]),
    questions: [] as Question[], strategy: 'Marks come from a complete file, attendance and a calm viva. Finish the file first, then prepare a one-line answer for each experiment.', books: '' })),
];

export const PAPER = [
  { name: 'Section A', marks: 14, time: 25, rule: 'All 7 short questions, 2 marks each. Two or three lines each.' },
  { name: 'Section B', marks: 21, time: 55, rule: 'Any 3 of 5, 7 marks each. Pick the ones with a diagram or numerical.' },
  { name: 'Section C', marks: 35, time: 90, rule: '5 questions, one per unit, choose part a or b. 7 marks each.' },
  { name: 'Check', marks: 0, time: 10, rule: 'Question numbers, units on numericals, labels on diagrams.' },
];
export const LINKS: { title: string; url: string; note: string }[] = [
  { title: 'AKTU website', url: 'https://aktu.ac.in', note: 'Circulars, syllabus and the final date sheet' },
  { title: 'AKTU One View', url: 'https://oneview.aktu.ac.in', note: 'Your results and marks' },
  { title: 'AKTU ERP', url: 'https://erp.aktu.ac.in', note: 'Exam form and admit card' },
  { title: 'Revised tentative date sheet, 24 Dec 2026', url: 'https://fms.aktu.ac.in/Resources/Attachments/Circular/211349pnlcljz0.pdf', note: 'Search the PDF for MCA' },
  { title: 'MCA first-year syllabus PDF', url: 'https://www.himt.ac.in/assets/pdf/syllabus/MCA%20_First_Year_Detailed_Syllabus_2024-25.pdf', note: 'AKTU document hosted by an affiliated college' },
  { title: 'AKTU MCA question papers', url: 'https://www.aktuonline.com/mca.html', note: 'Not an AKTU site. Year-wise papers for practice' },
  { title: 'NPTEL', url: 'https://nptel.ac.in', note: 'Free IIT lectures on C, COA and Discrete Maths' },
];
