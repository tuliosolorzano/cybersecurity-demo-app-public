/**
 * Sample data generation script
 * 
 * Usage: npm run sample -- --count 100
 * 
 * Creates sample vulnerability data for development and testing
 */

import * as fs from 'fs';
import * as path from 'path';

interface Vulnerability {
  id: string;
  title: string;
  description: string;
  severity: string;
  status: string;
  cvss?: number;
  cve?: string;
  discoveredAt: string;
  updatedAt: string;
  affectedSystems: string[];
  recommendation: string;
}

const severities = ['critical', 'high', 'medium', 'low', 'info'];
const statuses = ['open', 'in-progress', 'resolved', 'closed'];

const titles = [
  'SQL Injection vulnerability',
  'Cross-Site Scripting (XSS)',
  'Authentication bypass',
  'Privilege escalation',
  'Buffer overflow',
  'Remote code execution',
  'Insecure deserialization',
  'XML External Entity (XXE)',
  'Server-Side Request Forgery (SSRF)',
  'Insecure direct object reference',
  'Security misconfiguration',
  'Sensitive data exposure',
  'Missing encryption',
  'Broken access control',
  'Insufficient logging',
];

const systems = [
  'web-server-01',
  'web-server-02',
  'database-01',
  'api-gateway',
  'auth-service',
  'payment-service',
  'user-management',
  'file-storage',
  'email-service',
  'analytics-engine',
];

function randomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function randomDate(start: Date, end: Date): string {
  const timestamp = start.getTime() + Math.random() * (end.getTime() - start.getTime());
  return new Date(timestamp).toISOString();
}

function generateVulnerability(index: number): Vulnerability {
  const severity = randomElement(severities);
  const status = randomElement(statuses);
  const discoveredAt = randomDate(new Date(2024, 0, 1), new Date());
  
  return {
    id: `VULN-${String(index + 1).padStart(6, '0')}`,
    title: `${randomElement(titles)} in ${randomElement(systems)}`,
    description: `A ${severity} severity vulnerability was discovered that could allow an attacker to exploit the system. This vulnerability affects ${Math.floor(Math.random() * 5) + 1} systems and requires immediate attention.`,
    severity,
    status,
    cvss: severity === 'critical' ? 9.0 + Math.random() : 
          severity === 'high' ? 7.0 + Math.random() * 2 :
          severity === 'medium' ? 4.0 + Math.random() * 3 :
          severity === 'low' ? 1.0 + Math.random() * 3 :
          Math.random() * 4,
    cve: Math.random() > 0.5 ? `CVE-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}` : undefined,
    discoveredAt,
    updatedAt: randomDate(new Date(discoveredAt), new Date()),
    affectedSystems: Array.from(
      { length: Math.floor(Math.random() * 3) + 1 },
      () => randomElement(systems)
    ),
    recommendation: `Apply the latest security patches and update to the most recent version. Review access controls and implement proper input validation. Consider implementing additional monitoring and alerting for this vulnerability type.`,
  };
}

function parseArgs() {
  const args = process.argv.slice(2);
  let count = 100;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--count' && args[i + 1]) {
      count = parseInt(args[i + 1], 10);
      i++;
    }
  }

  return { count };
}

function main() {
  const { count } = parseArgs();

  console.log(`Generating ${count} sample vulnerabilities...`);

  const vulnerabilities: Vulnerability[] = [];
  for (let i = 0; i < count; i++) {
    vulnerabilities.push(generateVulnerability(i));
  }

  const outputPath = path.join(process.cwd(), 'data.json');
  fs.writeFileSync(outputPath, JSON.stringify(vulnerabilities, null, 2));

  console.log(`✓ Created ${outputPath}`);
  console.log(`  ${vulnerabilities.length} vulnerabilities`);
  console.log('\nNext steps:');
  console.log('  1. Run: npm run preprocess');
  console.log('  2. Run: npm run dev');
}

main();


