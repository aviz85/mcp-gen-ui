import { readFile } from 'fs/promises';
import { join } from 'path';
import { homedir } from 'os';
import type { McpConnectionConfig } from '@mcp-gen-ui/mcp-client';
import { z } from 'zod';

const ProfileSchema = z.object({
  name: z.string(),
  transport: z.enum(['streamable-http', 'sse', 'stdio']),
  url: z.string().optional(),
  command: z.string().optional(),
  args: z.array(z.string()).optional(),
  headers: z.record(z.string()).optional(),
});

type Profile = z.infer<typeof ProfileSchema>;

export async function loadProfile(
  profileName: string,
  configPath?: string
): Promise<McpConnectionConfig> {
  // Default profiles
  const defaultProfiles: Record<string, McpConnectionConfig> = {
    default: {
      transport: 'streamable-http',
      url: 'http://localhost:3002',
    },
    local: {
      transport: 'stdio',
      command: 'node',
      args: ['./servers/reference/dist/index.js', '--stdio'],
    },
  };

  // Check for default profile
  if (profileName in defaultProfiles) {
    return defaultProfiles[profileName];
  }

  // Try to load from config file
  const paths = [
    configPath,
    join(process.cwd(), 'configs', 'profiles', `${profileName}.json`),
    join(homedir(), '.mcp-ui', 'profiles', `${profileName}.json`),
  ].filter(Boolean) as string[];

  for (const path of paths) {
    try {
      const content = await readFile(path, 'utf-8');
      const profile = ProfileSchema.parse(JSON.parse(content));
      
      return {
        transport: profile.transport,
        url: profile.url,
        command: profile.command,
        args: profile.args,
        headers: profile.headers,
      };
    } catch {
      // Continue to next path
    }
  }

  throw new Error(`Profile not found: ${profileName}`);
}