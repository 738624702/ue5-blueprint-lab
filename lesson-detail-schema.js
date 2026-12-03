/* Shared optional lesson metadata and node data constructors. */
(() => {
  'use strict';

  /**
   * @typedef {{title: string, body: string, help: string, principle: string,
   *   search: string[], graph: StepGraph}} ExpandedLessonStep
   * @typedef {{nodes: object[], edges: object[], cases: object[], run: Function}} StepGraph
   * @typedef {{question: string, choices: string[], correct: number, explanation: string}} MicroChallenge
   * @typedef {{principle?: string, search?: string[], graph?: StepGraph}} OptionalStepDetails
   * @typedef {{microChallenge?: MicroChallenge}} OptionalCourseDetails
   */

  const n = (id, label, type, detail, column, row = 0) =>
    ({id, label, type, detail, x: 24 + 276 * column, y: 22 + 180 * row});
  const exec = (from, fromPin, to, toPin = 'Exec') =>
    ({from, fromPin, to, toPin, kind:'exec', label:fromPin});
  const data = (from, fromPin, to, toPin) =>
    ({from, fromPin, to, toPin, kind:'data', label:toPin});
  const relation = (from, fromPin, to, toPin) =>
    ({from, fromPin, to, toPin, kind:'relation', label:toPin});
  const scenario = (label, values = {}) => ({label, values});
  const quiz = (question, choices, correct, explanation) => ({question, choices, correct, explanation});
  const step = (title, body, principle, help, search, nodes, edges, cases, run) =>
    ({title, body, principle, help, search, graph:{nodes, edges, cases, run}});

  function attach(detailCourses) {
    for (const course of detailCourses) {
      const current = window.BLUEPRINT_COURSES.find(item => item.id === course.id);
      if (current?.steps.length !== course.steps.length) continue;
      Object.assign(current, course, {
        nodes: [...new Map(course.steps.flatMap(item => item.graph.nodes)
          .map(({label,type,detail}) => [label,{label,type,desc:detail}])).values()],
      });
    }
  }

  window.BlueprintLessonDetails = {node:n,exec,data,relation,scenario,quiz,step,attach};
})();
