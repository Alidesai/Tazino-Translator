'use strict';

// Chrome MV3 service-worker entry point. Firefox and Safari load these
// dependencies as ordered background.scripts entries instead.
importScripts('migration.js', 'text-utils.js', 'translation-prompts.js', 'background.js');
