/** Test data for the home page slider specs (tests/e2e/home/). */

/** The slider has three slides, each with the same text and a different image. */
export const SLIDER = {
  slideCount: 3,
};

/** 2.1: the buttons on every slide and the page each one opens. */
export const SLIDE_BUTTONS = [
  {
    name: 'Test Cases',
    button: 'testCasesButton',
    url: '/test_cases',
    title: 'Automation Practice Website for UI Testing - Test Cases',
  },
  {
    name: 'APIs list for practice',
    button: 'apiListButton',
    url: '/api_list',
    title: 'Automation Practice for API Testing',
  },
] as const;

/** Class expectations for the indicator dots when the slide at `index` (0-based) is showing. */
export function indicatorClasses(index: number): RegExp[] {
  return Array.from({ length: SLIDER.slideCount }, (_, i) =>
    i === index ? /active/ : /^((?!active).)*$/,
  );
}
