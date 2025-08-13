import { spawn } from 'child_process';
import chalk from 'chalk';
import ora from 'ora';

export async function devCommand(options: { port: string; host: string }) {
  const spinner = ora('Starting development servers...').start();

  try {
    // Start the web app
    const webProcess = spawn('npm', ['run', 'dev'], {
      cwd: process.cwd(),
      stdio: 'inherit',
      shell: true,
      env: {
        ...process.env,
        PORT: options.port,
        HOST: options.host,
      },
    });

    // Start the reference server
    const serverProcess = spawn('npm', ['run', 'dev'], {
      cwd: './servers/reference',
      stdio: 'inherit',
      shell: true,
      env: {
        ...process.env,
        PORT: '3002',
      },
    });

    spinner.succeed(chalk.green('Development servers started'));
    
    console.log('\\n' + chalk.blue('Available at:'));
    console.log(chalk.gray('  Web UI:    ') + chalk.cyan(`http://${options.host}:${options.port}`));
    console.log(chalk.gray('  MCP Server:') + chalk.cyan(`http://${options.host}:3002`));
    console.log('\\n' + chalk.gray('Press Ctrl+C to stop'));

    // Handle cleanup
    process.on('SIGINT', () => {
      webProcess.kill();
      serverProcess.kill();
      process.exit(0);
    });
  } catch (error) {
    spinner.fail(chalk.red('Failed to start development servers'));
    console.error(error);
    process.exit(1);
  }
}