#!/usr/bin/env node
import inquirer from 'inquirer';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { execSync } from 'child_process';
const __dirname = import.meta.dirname;

console.log('welcome to backend scaffolding tool!');
const answers = await inquirer.prompt([
  {
    type: 'input',
    name: 'projectName',
    message: "what's the project name?",
    default: 'myApp',
  },
  {
    type: 'rawlist',
    name: 'module_system',
    message: 'what module system?',
    choices: ['CommonJS', 'ESM'],
  },
]);

const targetDirectory = path.join(process.cwd(), answers.projectName);
const templateDirectory = path.join(__dirname, 'templates', 'express');
const baseTemplate = path.join(templateDirectory, 'base');
const features = await inquirer.prompt([
  {
    type: 'rawlist',
    name: 'database',
    message: 'what database?',
    choices: ['postgreSQL', 'none'],
  },
  {
    type: 'checkbox',
    name: 'utils',
    message: 'do you want to add utilities?',
    choices: ['appError', 'catchAsync'],
  },
]);

//copy base template
fs.cpSync(baseTemplate, targetDirectory, { recursive: true });

//copy DB template
if (features.database !== 'none') {
  const DBTemplate = path.join(templateDirectory, 'features', 'sql', 'files');
  fs.cpSync(DBTemplate, path.join(targetDirectory, 'src'), { recursive: true });
}

//copy features templates
features.utils.forEach((feat) => {
  const featTemplate = path.join(
    templateDirectory,
    'features',
    'utils',
    `${feat}`,
  );
  fs.cpSync(featTemplate, path.join(targetDirectory, 'src', 'utils'), {
    recursive: true,
  });
});

//updating project name in base package.json
const basePKG = JSON.parse(
  fs.readFileSync(path.join(targetDirectory, 'package.json'), 'utf8'),
);
basePKG.name = answers.projectName;

//merging to get final package.json
//what makes patches to package.json => DB (update regularly)
if (features.database !== 'none') {
  const DBPatch = JSON.parse(
    fs.readFileSync(
      path.join(templateDirectory, 'features', 'sql', 'package.patch.json'),
      'utf8',
    ),
  );
  //update dependencies
  basePKG.dependencies = {
    ...basePKG.dependencies,
    ...DBPatch.dependencies,
  };
}
//writing the final version
fs.writeFileSync(
  path.join(targetDirectory, 'package.json'),
  JSON.stringify(basePKG, null, 2),
);

//merging to get final .env
//what makes patches to .env => DB (update regularly)
if (features.database !== 'none') {
  let base_env = dotenv.parse(
    fs.readFileSync(path.join(targetDirectory, '.env')),
    'utf8',
  );
  const sql_env = dotenv.parse(
    fs.readFileSync(
      path.join(templateDirectory, 'features', 'sql', '.env.sql'),
    ),
  );

  base_env = { ...base_env, ...sql_env };

  const final_env = Object.entries(base_env)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  fs.writeFileSync(path.join(targetDirectory, '.env'), final_env + '\n');
}

//make the .gitignore valid
fs.renameSync(
  path.join(targetDirectory, '_gitignore'),
  path.join(targetDirectory, '.gitignore'),
);

execSync('npm install', { cwd: targetDirectory, stdio: 'inherit' });
