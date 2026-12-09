export const env = {
  DB: {
    prepare: () => ({
      bind: () => ({
        run: async () => ({ meta: {} }),
        first: async () => null,
        all: async () => ({ results: [] }),
      }),
      run: async () => ({ meta: {} }),
      first: async () => null,
      all: async () => ({ results: [] }),
    }),
  },
};
