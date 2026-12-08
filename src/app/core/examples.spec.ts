import clean from '../../../public/examples/clean-model.json';
import messy from '../../../public/examples/messy-model.json';
import { LINT_RULES, runLint } from './linter';
import { parseContentModel } from './parser';

/** Guards the bundled examples so they keep demonstrating what they claim. */
describe('bundled examples', () => {
    it('clean model parses without warnings and has no lint issues', () => {
        const result = parseContentModel(clean);

        if (!result.ok) throw new Error(JSON.stringify(result.errors));

        expect(result.warnings).toEqual([]);
        expect(runLint(result.model)).toEqual([]);
    });

    it('messy model triggers every lint rule and some parser warnings', () => {
        const result = parseContentModel(messy);

        if (!result.ok) throw new Error(JSON.stringify(result.errors));

        expect(result.warnings.map((w) => w.code).sort()).toEqual([
            'editorInterfaceUnknownContentType',
            'unknownTargetContentType',
        ]);
        const triggered = new Set(runLint(result.model).map((i) => i.ruleId));
        expect([...triggered].sort()).toEqual(LINT_RULES.map((r) => r.id).sort());
    });
});
