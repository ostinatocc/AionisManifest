@manifest {
  id: "primary-doc"
  version: "1.0"
}

@manifest {
  id: "secondary-doc"
  version: "2.0"
}

@context {
  objective: "Trigger duplicate manifest diagnostic"
}

@execute {
  module: "demo.duplicate.v1"
  input_ref: "ctx"
  output_ref: "out.duplicate"
}
