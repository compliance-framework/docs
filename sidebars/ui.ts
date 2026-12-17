// Curated: groups the UI docs the way the UI's own sidebar does (This System, Global).
// Reference items link to guides in the other group and resolve inside each version.
export default {
  main: [
    "index",
    "navigation",
    "configuration",
    {
      "type": "category",
      "label": "This System",
      "collapsed": false,
      "items": [
        "features/evidence",
        "features/controls",
        "features/risks",
        {
          "type": "ref",
          "label": "Workflow instances",
          "id": "features/workflows"
        },
        "features/systems"
      ]
    },
    {
      "type": "category",
      "label": "Global",
      "collapsed": false,
      "items": [
        {
          "type": "ref",
          "label": "Global evidence",
          "id": "features/evidence"
        },
        {
          "type": "ref",
          "label": "Compliance Map",
          "id": "features/controls"
        },
        "features/workflows",
        "features/agents",
        "features/effects",
        "features/filter-badges",
        "features/control-definitions",
        "features/administration"
      ]
    },
    "upgrade-to-2.16",
    "release-notes"
  ],
};
