from readback import compare, norm

def check(script, spoken, tail):
    tokens = [(norm(w), i/2, w) for i,w in enumerate(spoken.split())]
    labels = [dict(label='KEPT',word=w) for w in spoken.split()]
    labels += [dict(label='DROPPED',word=w) for w in tail.split()]
    return compare(script,tokens,labels)

r = check('Tag us. Stay tuned.', 'Tag us.', 'And leave your name. Stay tuned.')
assert r['dropped_after_last_take']=='And leave your name. Stay tuned.'
assert r['script_differences'][0]['script']=='Stay tuned.'
assert check('Three offices','Two offices','')['script_differences'][0]['heard']=='Two'
assert not check('It’s here.',"it's HERE!",'')['script_differences']
print('Extra CTA, omitted sign-off, misread and typography checks passed.')
