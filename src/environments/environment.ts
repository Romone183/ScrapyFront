// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  supabase: {
    url: 'https://vhhhckbdcnoztezkaceh.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZoaGhja2JkY25venRlemthY2VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2MDI4NjUsImV4cCI6MjA3NzE3ODg2NX0.7iynHzylphk7TxsIm9o7mwj98d0qYF19x0FYLzkvYvA'
  },
  octoparse: {
    apiUrl: 'https://dataapi.octoparse.com',
    apiKey: 'YOUR_OCTOPARSE_API_KEY',
    taskId: 'YOUR_TASK_ID'
  }
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/plugins/zone-error';  // Included with Angular CLI.
