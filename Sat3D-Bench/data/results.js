// Source: supplied manuscript, Table 2 (p. 7). Values are transcribed without re-normalization.
window.BENCHMARK = {
  "metrics": [
    {
      "key": "qalign",
      "label": "Q-Align-I",
      "direction": "up",
      "description": "Reference-free visual quality of complete generated views."
    },
    {
      "key": "psnr",
      "label": "PSNR",
      "direction": "up",
      "description": "Pixel-level color and brightness agreement with reference renderings."
    },
    {
      "key": "ssim",
      "label": "SSIM",
      "direction": "up",
      "description": "Local image-structure similarity with reference renderings."
    },
    {
      "key": "lpips",
      "label": "LPIPS",
      "direction": "down",
      "description": "Learned perceptual distance to reference renderings."
    },
    {
      "key": "ncd",
      "label": "NCD",
      "direction": "down",
      "description": "Bidirectional average surface distance on independently normalized meshes."
    },
    {
      "key": "fscore",
      "label": "F-score",
      "direction": "up",
      "description": "Surface matching within a fixed distance tolerance, combining precision and recall."
    },
    {
      "key": "recall",
      "label": "Recall",
      "direction": "up",
      "description": "Fraction of the reference surface recovered within a fixed distance tolerance."
    },
    {
      "key": "ulip",
      "label": "ULIP-I",
      "direction": "up",
      "description": "Global semantic alignment between the input satellite image and generated shape, using ULIP-2."
    },
    {
      "key": "uni3d",
      "label": "Uni3D-I",
      "direction": "up",
      "description": "Global input-image and generated-shape alignment using Uni3D."
    },
    {
      "key": "absrel",
      "label": "AbsRel",
      "direction": "down",
      "description": "Average relative error of relative-elevation maps, retaining missing predicted surfaces."
    },
    {
      "key": "delta1",
      "label": "δ₁",
      "direction": "up",
      "description": "Fraction of locations satisfying the relative-elevation ratio tolerance."
    }
  ],
  "rows": [
    {
      "method": "Sat2Density",
      "category": "satellite",
      "values": [
        2.86,
        7.03,
        0.173,
        0.705,
        0.042,
        0.186,
        0.333,
        0.079,
        0.114,
        2.215,
        0.152
      ]
    },
    {
      "method": "Sat2Density++",
      "category": "satellite",
      "values": [
        2.192,
        9.86,
        0.206,
        0.515,
        0.06,
        0.071,
        0.069,
        0.054,
        0.074,
        3.207,
        0.116
      ]
    },
    {
      "method": "Sat3DGen",
      "category": "satellite",
      "values": [
        2.337,
        12.28,
        0.209,
        0.46,
        0.042,
        0.1,
        0.124,
        0.079,
        0.074,
        2.414,
        0.143
      ]
    },
    {
      "method": "TRELLIS",
      "category": "general",
      "values": [
        2.231,
        8.02,
        0.153,
        0.558,
        0.046,
        0.154,
        0.141,
        0.123,
        0.191,
        1.042,
        0.107
      ]
    },
    {
      "method": "TRELLIS.2",
      "category": "general",
      "values": [
        1.454,
        6.3,
        0.133,
        0.675,
        0.049,
        0.113,
        0.088,
        0.08,
        0.183,
        1.074,
        0.051
      ]
    },
    {
      "method": "Pixal3D",
      "category": "general",
      "values": [
        1.962,
        5.95,
        0.167,
        0.714,
        0.204,
        0.03,
        0.026,
        0.083,
        0.129,
        3.731,
        0.028
      ]
    },
    {
      "method": "Hunyuan3D-2.1",
      "category": "general",
      "values": [
        2.22,
        10.41,
        0.164,
        0.582,
        0.21,
        0.026,
        0.031,
        -0.01,
        0.111,
        24.917,
        0.012
      ]
    },
    {
      "method": "Step1X-3D",
      "category": "general",
      "values": [
        2.044,
        7.89,
        0.128,
        0.558,
        0.071,
        0.135,
        0.15,
        0.092,
        0.114,
        3.387,
        0.097
      ]
    },
    {
      "method": "Direct3D-S2",
      "category": "general",
      "values": [
        2.172,
        6.43,
        0.182,
        0.747,
        0.158,
        0.067,
        0.098,
        0.071,
        0.112,
        9.663,
        0.04
      ]
    },
    {
      "method": "TripoSG",
      "category": "general",
      "values": [
        2.09,
        6.47,
        0.172,
        0.735,
        0.175,
        0.049,
        0.096,
        0.091,
        0.113,
        10.997,
        0.02
      ]
    },
    {
      "method": "Hi3DGen",
      "category": "general",
      "values": [
        2.49,
        7.03,
        0.184,
        0.717,
        0.114,
        0.09,
        0.182,
        0.09,
        0.109,
        9.685,
        0.057
      ]
    },
    {
      "method": "Direct3D",
      "category": "general",
      "values": [
        2.153,
        6.09,
        0.184,
        0.723,
        0.07,
        0.112,
        0.119,
        0.099,
        0.135,
        2.82,
        0.098
      ]
    },
    {
      "method": "InstantMesh",
      "category": "general",
      "values": [
        2.399,
        7.0,
        0.17,
        0.696,
        0.221,
        0.022,
        0.025,
        0.022,
        0.097,
        12.098,
        0.013
      ]
    },
    {
      "method": "CRM",
      "category": "general",
      "values": [
        1.953,
        9.45,
        0.189,
        0.558,
        0.125,
        0.075,
        0.084,
        0.052,
        0.085,
        6.335,
        0.073
      ]
    },
    {
      "method": "SAM 3D Objects",
      "category": "general",
      "values": [
        2.166,
        9.51,
        0.184,
        0.578,
        0.048,
        0.126,
        0.131,
        0.046,
        0.08,
        1.526,
        0.13
      ]
    },
    {
      "method": "TripoSR",
      "category": "general",
      "values": [
        2.336,
        6.88,
        0.173,
        0.675,
        0.157,
        0.033,
        0.034,
        -0.016,
        0.075,
        8.672,
        0.021
      ]
    },
    {
      "method": "Michelangelo",
      "category": "general",
      "values": [
        2.835,
        6.21,
        0.194,
        0.796,
        0.151,
        0.055,
        0.086,
        0.092,
        0.089,
        7.702,
        0.024
      ]
    },
    {
      "method": "SceneGen",
      "category": "scene",
      "values": [
        2.212,
        7.85,
        0.142,
        0.571,
        0.055,
        0.138,
        0.147,
        0.129,
        0.163,
        2.1,
        0.094
      ]
    },
    {
      "method": "WonderWorld",
      "category": "scene",
      "values": [
        1.785,
        6.57,
        0.159,
        0.656,
        0.223,
        0.032,
        0.026,
        0.051,
        0.081,
        4.773,
        0.042
      ]
    },
    {
      "method": "EvoScene",
      "category": "scene",
      "values": [
        2.181,
        7.35,
        0.157,
        0.594,
        0.054,
        0.153,
        0.134,
        0.065,
        0.181,
        1.056,
        0.116
      ]
    },
    {
      "method": "SynCity",
      "category": "scene",
      "values": [
        2.22,
        8.07,
        0.147,
        0.555,
        0.045,
        0.152,
        0.147,
        0.128,
        0.184,
        1.305,
        0.104
      ]
    },
    {
      "method": "Extend3D",
      "category": "scene",
      "values": [
        2.219,
        10.1,
        0.219,
        0.415,
        0.036,
        0.193,
        0.179,
        0.099,
        0.157,
        0.758,
        0.154
      ]
    }
  ],
  "source": {
    "title": "Sat3D-Bench: Benchmarking Large-Scale 3D Scene Generation from a Single Satellite Image",
    "page": 7,
    "table": 2,
    "sceneCount": 550,
    "subsetSceneCounts": {
      "Pixal3D": 540,
      "EvoScene": 534
    },
    "note": "Table 2 means use 550 scenes for most methods, 540 successfully evaluated scenes for Pixal3D, and 534 for EvoScene. Metrics are reported separately; no aggregate score is computed here."
  }
};
