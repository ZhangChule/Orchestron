function cloneValue(value) {
  return JSON.parse(JSON.stringify(value))
}

function createFixtureTemplate() {
  const latestWallErrorPoints = [
    {
      computed_actual_thickness: 5.08,
      coordinate_space: 'workpieceLocalMm',
      design_surface_error: 0.08,
      execution_radial_depth: 0.92,
      execution_surface_error: 0.12,
      id: 'wall-point-001',
      stiffness: 38.4,
      x: 12.5,
      y: 8.25,
      z: 3.5,
    },
    {
      computed_actual_thickness: 4.94,
      coordinate_space: 'workpieceLocalMm',
      design_surface_error: -0.06,
      execution_radial_depth: 0.92,
      execution_surface_error: 0.1,
      id: 'wall-point-002',
      stiffness: 41.2,
      x: 25,
      y: 8.25,
      z: 3.5,
    },
  ]
  const staleWallErrorPoints = [
    {
      computed_actual_thickness: 5.11,
      coordinate_space: 'workpieceLocalMm',
      design_surface_error: 0.11,
      execution_radial_depth: 0.88,
      execution_surface_error: 0.14,
      id: 'wall-point-001',
      stiffness: 38.4,
      x: 12.5,
      y: 8.25,
      z: 3.5,
    },
  ]
  const adapterWorkpiece = {
    base_height: 15,
    base_width: 120,
    height: 55,
    length: 120,
    thickness: 6,
  }
  const adapterGeometryMetadata = {
    coordinate_space: 'workpieceLocalMm',
    design_surface_thickness: 5,
    workpiece: adapterWorkpiece,
  }
  const adapterRequest = {
    process: {
      axial_depth: 5,
      cutting_mode: 'down_milling',
      feed_rate: 64,
      radial_depth: 0.92,
      spindle_speed: 5000,
    },
    workpiece: adapterWorkpiece,
  }
  const operationToolpath = {
    coordinateSpace: 'workpieceLocalMm',
    segments: [{
      mode: 'cut',
      speedMmPerSec: 16,
      spindleRpm: 5000,
      to: { x: -54, y: 30, z: 128 },
    }],
    start: { x: 0, y: 50, z: -8 },
  }
  const unityAdapterInput = {
    geometry_metadata: adapterGeometryMetadata,
    node_result_version_id: 'vm-wall-error-result-v2',
    points: latestWallErrorPoints.map((point) => ({
      error: point.design_surface_error,
      execution_radial_depth: point.execution_radial_depth,
      id: point.id,
      stiffness: point.stiffness,
      x: point.x,
      y: point.y,
      z: point.z,
    })),
    preview_level: 'operation',
    request: adapterRequest,
    source_node_id: 'vm-wall-error-1',
    toolpath: operationToolpath,
  }
  const graph = {
    edges: [
      { from: 'logic-quality-gate-1', kind: 'dataflow', scope: 'external', to: 'wtc-input-1' },
      { from: 'wtc-input-1', kind: 'dataflow', scope: 'internal', to: 'wtc-process-1' },
      { from: 'wtc-process-1', kind: 'dataflow', scope: 'internal', to: 'wtc-output-1' },
      { from: 'wtc-output-1', kind: 'dataflow', scope: 'external', to: 'vm-upstream-1' },
      { from: 'vm-upstream-1', kind: 'dataflow', scope: 'external', to: 'vm-wall-error-1' },
    ],
    nodes: [
      {
        data: { condition: 'incoming geometry is available' },
        id: 'logic-quality-gate-1',
        label: 'Quality gate',
        x: 80,
        y: 160,
        type: 'logic',
      },
      {
        data: { artifact_role: 'process_input' },
        groupId: 'wtc-process-group-1',
        id: 'wtc-input-1',
        label: 'WTC input',
        x: 280,
        y: 160,
        type: 'processInput',
      },
      {
        data: { processKind: 'wall-thickness-compensation' },
        groupId: 'wtc-process-group-1',
        id: 'wtc-process-1',
        label: 'Wall thickness compensation',
        x: 430,
        y: 160,
        processKind: 'wall-thickness-compensation',
        type: 'process',
      },
      {
        data: { artifact_role: 'process_output' },
        groupId: 'wtc-process-group-1',
        id: 'wtc-output-1',
        label: 'WTC output',
        x: 620,
        y: 160,
        type: 'processOutput',
      },
      {
        data: { type: 'wall_error', wallErrorPoints: [] },
        id: 'vm-upstream-1',
        label: 'VM A · upstream',
        params: { workpiece_source: { mode: 'file' } },
        x: 800,
        y: 160,
        type: 'virtual',
      },
      {
        data: {
          summary: { average_abs_design_surface_error: 0.07, point_count: 2 },
          type: 'wall_error',
          wallErrorPoints: latestWallErrorPoints,
        },
        id: 'vm-wall-error-1',
        label: 'VM B · wall-error prediction',
        params: {
          toolpath: operationToolpath,
          workpiece_source: { mode: 'upstream_node', upstream_virtual_node_id: 'vm-upstream-1' },
        },
        x: 1010,
        y: 160,
        type: 'virtual',
      },
    ],
    workflowId: 'industrial-workbench-fixture-v1',
  }
  const latestResult = {
    model_version: 'wall-error-model-fixture-v1',
    node_id: 'vm-wall-error-1',
    node_result_version_id: 'vm-wall-error-result-v2',
    parameter_base_version_id: 'parameter-base-v2',
    result_created_at: '2026-07-13T08:30:00.000Z',
    stale: false,
    stale_reason: null,
    type: 'wall_error',
    wallErrorPoints: latestWallErrorPoints,
  }
  const staleResult = {
    model_version: 'wall-error-model-fixture-v1',
    node_id: 'vm-wall-error-1',
    node_result_version_id: 'vm-wall-error-result-v1',
    parameter_base_version_id: 'parameter-base-v1',
    result_created_at: '2026-07-13T08:00:00.000Z',
    stale: true,
    stale_reason: 'upstream parameter base changed',
    type: 'wall_error',
    wallErrorPoints: staleWallErrorPoints,
  }
  const unityAdapterPayload = {
    node_result_version_id: 'vm-wall-error-result-v2',
    payload_schema_version: 'unity-machining-job-v1',
    points: [
      {
        error: 0.08,
        id: 'wall-point-001',
        stiffness: 38.4,
        x: 7.33,
        y: 3.5,
        z: -12.5,
      },
      {
        error: -0.06,
        id: 'wall-point-002',
        stiffness: 41.2,
        x: 7.33,
        y: 3.5,
        z: -25,
      },
    ],
    preview_level: 'operation',
    process: {
      axialDepth: 5,
      cuttingMode: 'down_milling',
      feedRate: 64,
      radialDepth: 0.92,
      spindleSpeed: 5000,
    },
    source: 'workflow_platform',
    source_node_id: 'vm-wall-error-1',
    toolpath: operationToolpath,
    type: 'unity_machining_job',
    workpiece: {
      baseHeight: 15,
      baseWidth: 120,
      height: 55,
      length: 120,
      thickness: 5,
    },
  }
  const visualizationSession = {
    active: false,
    created_at: '2026-07-13T08:31:00.000Z',
    created_by: 'workflow_auto_run',
    geometry_artifact_id: null,
    node_display_label: 'VM B · wall-error prediction',
    node_result_version_id: 'vm-wall-error-result-v2',
    parameter_base_version_id: 'parameter-base-v2',
    payload_schema_version: 'workflow-visualization-session.v1',
    payload_summary: {
      error_max: 0.08,
      error_min: -0.06,
      max_abs_error: 0.08,
      point_count: 2,
      radial_depth: 0.92,
      toolpath_segment_count: 1,
    },
    preview_session_id: 'visualization-vm-wall-error-1',
    runtime_warning: null,
    scene_payload: {
      type: 'virtual_machining_scene',
      workpiece: adapterWorkpiece,
    },
    status: 'ready',
    unity_payload: {
      ...unityAdapterPayload,
      node_display_label: 'VM B · wall-error prediction',
      node_result_version_id: 'vm-wall-error-result-v2',
      parameter_base_version_id: 'parameter-base-v2',
      source_node_id: 'vm-wall-error-1',
      visualization_source: {
        node_display_label: 'VM B · wall-error prediction',
        node_id: 'vm-wall-error-1',
        node_result_version_id: 'vm-wall-error-result-v2',
      },
    },
    unity_payload_ref: null,
    virtual_node_id: 'vm-wall-error-1',
    visualization_session_id: 'visualization-vm-wall-error-1',
  }
  const artifacts = {
    predictionOnly: {
      artifact_id: 'geometry-prediction-vm-wall-error-1',
      artifact_type: 'current_thickness_field',
      created_at: '2026-07-13T08:30:00.000Z',
      data_base64: null,
      derived_fields: {
        current_thickness_field: {
          field_type: 'current_thickness_field',
          source_node_id: 'vm-wall-error-1',
          source_result_version_id: 'vm-wall-error-result-v2',
          values: [5.08, 4.94],
        },
      },
      format: 'prediction-current-thickness-field.v0',
      run_id: 'run-industrial-fixture-1',
      schema_version: 'geometry-artifact.v0',
      source_node_id: 'vm-wall-error-1',
      source_result_version_id: 'vm-wall-error-result-v2',
      source_visualization_session_id: null,
      stale: false,
      stale_reason: null,
      summary: { prediction_only: true },
    },
    triDexel: {
      artifact_id: 'geometry-tridexel-vm-upstream-1',
      artifact_type: 'tridexel_image',
      created_at: '2026-07-13T08:20:00.000Z',
      data_base64: 'dHJpZGV4ZWwtZml4dHVyZQ==',
      format: 'unity-tridexel-image-base64',
      geometry_metadata: adapterGeometryMetadata,
      restorable: true,
      run_id: 'run-industrial-fixture-1',
      schema_version: 'geometry-artifact.v0',
      source_node_id: 'vm-upstream-1',
      source_result_version_id: 'vm-upstream-result-v1',
      source_visualization_session_id: 'visualization-vm-upstream-1',
      stale: false,
      stale_reason: null,
    },
  }
  const workflowState = {
    active_geometry_artifact_refs: { 'vm-wall-error-1': 'geometry-tridexel-vm-upstream-1' },
    event_log: [{
      event_type: 'node_completed',
      node_id: 'vm-wall-error-1',
      summary: 'Wall-error prediction completed for VM B',
      timestamp: '2026-07-13T08:30:00.000Z',
    }],
    geometry_artifacts: [artifacts.predictionOnly, artifacts.triDexel],
    node_result_versions: [
      { node_id: 'vm-upstream-1', node_result_version_id: 'vm-upstream-result-v1', stale: false },
      { node_id: 'vm-wall-error-1', node_result_version_id: 'vm-wall-error-result-v1', stale: true },
      { node_id: 'vm-wall-error-1', node_result_version_id: 'vm-wall-error-result-v2', stale: false },
    ],
    node_results: {
      'vm-wall-error-1': { result: latestResult, status: 'succeeded' },
    },
    parameter_base_versions: [{ base_version_id: 'parameter-base-v2', virtual_node_id: 'vm-wall-error-1' }],
    process_parameters: { radial_depth: 0.92 },
    run_id: 'run-industrial-fixture-1',
    runtime_metrics: { average_abs_design_surface_error: 0.07 },
    status: 'completed',
    visualization_sessions: [visualizationSession],
    workflow_id: graph.workflowId,
  }
  const snapshotDocument = {
    app_version: 'industrial-workbench-fixture',
    exported_at: '2026-07-13T08:32:00.000Z',
    node_results: workflowState.node_results,
    run_mode: 'run_all',
    schema_version: 'workflow-platform-run-snapshot.v2',
    timestamp: '2026-07-13T08:32:00.000Z',
    workflow_graph: {
      edges: graph.edges,
      nodes: graph.nodes,
      selected_node_id: 'wtc-process-1',
    },
    workflow_state: workflowState,
  }

  return {
    artifacts,
    baseline: {
      baseRef: 'b6e45c9fecddedb47353a2145d29eea268b884e6',
      branch: 'feat/orchestron-functionblock-workflow',
      commitAllowed: false,
      worktreeClean: false,
      worktreeMode: 'mixed-v0-v1-no-commit',
    },
    graph,
    groupDelete: {
      expectedNodeIds: ['wtc-input-1', 'wtc-process-1', 'wtc-output-1'],
      groupId: 'wtc-process-group-1',
    },
    layout: {
      arrangeInput: {
        edges: graph.edges,
        nodes: graph.nodes.map(({ groupId, id, type, x, y }) => ({ groupId, id, type, x, y })),
      },
      expectedCanvasViewport: { height: 720, width: 1280 },
    },
    selection: {
      canonicalNodeId: 'wtc-process-1',
      selectedNodeId: 'wtc-process-1',
    },
    snapshot: {
      document: snapshotDocument,
      json: JSON.stringify(snapshotDocument),
      restoreExpectation: {
        selectedNodeId: 'wtc-process-1',
        workflowStatus: 'completed',
      },
    },
    unityAdapterInput,
    unityAdapterPayload,
    visualizationSession,
    vm: {
      byNodeId: {
        'vm-upstream-1': {
          latestResultVersionId: 'vm-upstream-result-v1',
          triDexelArtifactId: 'geometry-tridexel-vm-upstream-1',
        },
        'vm-wall-error-1': {
          latestResultVersionId: 'vm-wall-error-result-v2',
          staleResultVersionId: 'vm-wall-error-result-v1',
        },
      },
      latestResult,
      nodeId: 'vm-wall-error-1',
      staleResult,
    },
    wallError: {
      request: {
        endpoint: '/prediction/wall-error',
        payload: adapterRequest,
      },
      response: {
        result: {
          points: latestWallErrorPoints,
          type: 'wall_error',
        },
      },
      summary: {
        average_abs_design_surface_error: 0.07,
        point_count: 2,
      },
    },
    workflowState,
  }
}

export function createIndustrialWorkbenchFixture() {
  return cloneValue(createFixtureTemplate())
}
