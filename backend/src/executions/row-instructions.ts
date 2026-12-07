import { Instruction } from '../recipe-content/content.types';
import { InstructionPosition, RowProgress } from './execution.types';

export function startOf(instruction: Instruction): InstructionPosition {
  return instruction.kind === 'group'
    ? { instructionKey: instruction.key, innerKey: instruction.instructions[0].key, repetition: 1 }
    : { instructionKey: instruction.key, innerKey: null, repetition: null };
}

export function endOf(instruction: Instruction, row: RowProgress): InstructionPosition {
  if (instruction.kind !== 'group') return startOf(instruction);
  const repetition = instruction.repeat.mode === 'fixed'
    ? instruction.repeat.count
    : Math.max(row.groups[instruction.key]?.repetitions ?? 0, 1);
  return {
    instructionKey: instruction.key,
    innerKey: instruction.instructions[instruction.instructions.length - 1].key,
    repetition,
  };
}

export function locate(instructions: Instruction[], position: InstructionPosition) {
  const index = instructions.findIndex(({ key }) => key === position.instructionKey);
  const instruction = instructions[index];
  const inner = instruction.kind === 'group'
    ? instruction.instructions.findIndex(({ key }) => key === position.innerKey)
    : 0;
  return { index, instruction, inner };
}

export function previousInRow(instructions: Instruction[], row: RowProgress): InstructionPosition | null {
  const position = row.position!;
  const { index, instruction, inner } = locate(instructions, position);
  if (instruction.kind === 'group') {
    if (inner > 0) {
      return { ...position, innerKey: instruction.instructions[inner - 1].key };
    }
    if (position.repetition! > 1) {
      return {
        instructionKey: instruction.key,
        innerKey: instruction.instructions[instruction.instructions.length - 1].key,
        repetition: position.repetition! - 1,
      };
    }
  }
  return index > 0 ? endOf(instructions[index - 1], row) : null;
}
