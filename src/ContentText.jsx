import { Fragment } from 'react'

export function ContentText({ children }) {
  return String(children)
    .split('\n')
    .map((line, index) => (
      <Fragment key={`${index}-${line}`}>
        {index > 0 && <br />}
        {line}
      </Fragment>
    ))
}
