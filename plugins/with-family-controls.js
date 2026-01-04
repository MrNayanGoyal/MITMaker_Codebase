/**
 * V2: Screen Time API Plugin
 * 
 * This plugin is for v2 release. It's commented out in app.json for v1.
 * 
 * Expo config plugin to add FamilyControls entitlement
 * This is required for iOS Screen Time API access
 */

// V2: Screen Time API - Commented out for v1 release
/*
const { withEntitlementsPlist } = require('@expo/config-plugins');

const withFamilyControls = (config) => {
  return withEntitlementsPlist(config, (config) => {
    config.modResults['com.apple.developer.family-controls'] = true;
    return config;
  });
};

module.exports = withFamilyControls;
*/

