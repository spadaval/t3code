export type BranchMark = {
  merged: boolean;
  /**
   * The ref read: the branch, or `<remote>/<branch>`.
   */
  name: string;
};
