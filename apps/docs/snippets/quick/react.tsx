import { describeError, ImzoProvider, useKeys, useLogin } from '@imzokit/react';

function Login() {
  const { keys } = useKeys(); // desktop E-IMZO keys: { id, label, name, pinfl, expired, … }
  const login = useLogin(); // challenge → sign → your backend → { user: Person }
  if (login.result) return <p>Xush kelibsiz, {login.result.user.name}</p>;
  return (
    <>
      {keys.map((key) => (
        <button key={key.id} disabled={key.expired} onClick={() => login.run(key)}>
          {key.label}
        </button>
      ))}
      <button onClick={() => login.run('mobile')}>E-IMZO ilovasi (ID-karta)</button>
      {login.prompt?.type === 'qr' && <div dangerouslySetInnerHTML={{ __html: login.prompt.svg }} />}
      {login.error && <p role="alert">{describeError(login.error)}</p>}
    </>
  );
}

export const App = () => (
  <ImzoProvider>
    <Login />
  </ImzoProvider>
);
